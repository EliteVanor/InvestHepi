/**
 * Eastmoney's public intraday series (the data behind its own web charts; keyless JSON) for markets
 * that have no other intraday source reachable from a cloud server: Nikkei 225, Hang Seng, DAX,
 * FTSE 100, Euro Stoxx 50, S&P 500, Dow and WTI. One request returns the latest session's minute
 * prices (Beijing time) and the previous session's close.
 *
 * Checked from a cloud sandbox Nov 17 2026: previous closes matched our official ones exactly for
 * S&P 500, Dow, DAX and FTSE. Rejected: its "NDX" is the Nasdaq Composite (25,136 vs the Nasdaq 100
 * at ~27,944), Shanghai (1.000001) and KOSPI timed out every time, gold was unreliable. The service is
 * flaky from abroad (timeouts, 502s), so requests go one at a time, a network error or 5xx is tried
 * once more after a pause (never a 429: that's a rate limit to respect), answers are cached a minute
 * and failures 15 seconds, and a failure falls through to the next source. After 4 requests in a row without an answer nobody asks
 * for 30 seconds, and only the first of them is worth the pause (V_55: 9 symbols, one after another, cost a reader 12 s and more).
 */
import { PRICE_WAIT_MS, timedOut } from "./source-rest";
import { exchangeTz } from "./symbols";
import { dayIn } from "./dates";
import { getJSON, setJSON } from "./store";

export const EM_SECID: Record<string, string> = {
  "^N225": "100.N225",
  "^HSI": "100.HSI",
  "^GDAXI": "100.GDAXI",
  "^FTSE": "100.FTSE",
  "^STOXX50E": "100.SX5E",
  "^IBEX": "100.IBEX",
  "^GSPC": "100.SPX",
  "^DJI": "100.DJIA",
  "CL=F": "102.CL00Y",
};
export const hasEastmoney = (s: string) => !!EM_SECID[s];

export interface EmSession {
  symbol: string;
  /** The previous session's close. */
  preClose: number;
  /** Minute prices of the latest session: [unix seconds, price]. */
  points: [number, number][];
  /** Exchange-local date of that session. */
  session: string;
  last: number;
  asOf: number;
  /** Served from the last good answer saved in the store (the live request failed); when it was fetched. */
  savedAt?: number;
}

/** "2026-11-17 09:31" in Beijing time (UTC+8) → unix seconds. Exported for tests. */
export const beijingToUnix = (s: string) => Date.parse(`${s.replace(" ", "T")}:00+08:00`) / 1000;

/** Parse a trends2 reply. Exported for tests. */
export function parseTrends(j: unknown, symbol: string): EmSession | null {
  const d = (j as { data?: { preClose?: number; trends?: string[] } })?.data;
  if (!d || !Number.isFinite(d.preClose) || !Array.isArray(d.trends) || !d.trends.length) return null;
  const points = d.trends
    .map((row) => row.split(","))
    .map(([t, p]) => [beijingToUnix(t), Number(p)] as [number, number])
    .filter(([t, p]) => Number.isFinite(t) && Number.isFinite(p) && p > 0);
  if (!points.length) return null;
  const [asOf, last] = points.at(-1)!;
  // Futures trade nearly around the clock: a CME session opens at 18:00 New York the evening before,
  // so its trading day is the New York date six hours later.
  const futures = symbol.endsWith("=F");
  return { symbol, preClose: d.preClose!, points, session: dayIn(exchangeTz(symbol), (asOf + (futures ? 6 * 3600 : 0)) * 1000), last, asOf };
}

/**
 * The stand-in copy for a request that fails later, kept here and in the store. The store gets one write per symbol
 * an hour, and one in 6 hours once the price stands still. What another instance needs from it is the previous close, which
 * stays the same all session (V_46: every 10 minutes was the largest user of the database).
 */
type Kept = EmSession & { fetchedAt: number };
const KEEP_MS = 60 * 60_000;
const KEEP_STILL_MS = 6 * 3600_000;
const GOOD_FOR_MS = 12 * 3600_000;
const kept = new Map<string, { latest: Kept; stored: Kept }>();
async function keepCopy(symbol: string, v: EmSession): Promise<void> {
  const latest = { ...v, fetchedAt: Date.now() };
  const stored = kept.get(symbol)?.stored;
  const due = !stored || stored.session !== v.session || latest.fetchedAt - stored.fetchedAt >= (stored.asOf === v.asOf ? KEEP_STILL_MS : KEEP_MS);
  kept.set(symbol, { latest, stored: due ? latest : stored });
  if (due) await setJSON(`em:${symbol}`, latest).catch(() => {});
}

const cache = new Map<string, { at: number; v: EmSession | null }>();
const TTL_MS = 60_000;
const FAIL_TTL_MS = 15_000;
/** One request at a time: parallel bursts were what timed out. */
let queue: Promise<unknown> = Promise.resolve();

/** Requests in a row that got no answer (a network error or a 5xx; a 429 or "no data" is an answer). */
let silent = 0;
let quietUntil = 0;
const SILENT_MAX = 4;
const QUIET_MS = 30_000;

/** A failure that took longer than this is not tried again at once: its "busy" comes after 3 seconds, and two indexes cost a page 13 (V_63). */
const QUICK_MS = 1500;

/** One request, and a second one after a pause when the first failed quickly and the service was answering until now. */
async function askTrends(secid: string, symbol: string, ndays = 1): Promise<EmSession | null> {
  const before = silent;
  const since = Date.now();
  const r = await fetchTrends(secid, symbol, ndays);
  if (r.v || !r.retry || before || Date.now() < quietUntil || Date.now() - since > QUICK_MS) return r.v;
  await new Promise((ok) => setTimeout(ok, 1500));
  return (await fetchTrends(secid, symbol, ndays)).v;
}

async function fetchTrends(secid: string, symbol: string, ndays = 1): Promise<{ v: EmSession | null; retry: boolean }> {
  if (Date.now() < quietUntil) return { v: null, retry: true };
  const unanswered = () => {
    if (++silent >= SILENT_MAX) quietUntil = Date.now() + QUIET_MS;
    return { v: null, retry: true };
  };
  try {
    const r = await fetch(`https://push2his.eastmoney.com/api/qt/stock/trends2/get?secid=${secid}&fields1=f1,f2,f8&fields2=f51,f53&ndays=${ndays}&iscr=0`, { signal: AbortSignal.timeout(PRICE_WAIT_MS), cache: "no-store" });
    if (r.status >= 500) return unanswered();
    silent = 0;
    if (!r.ok) return { v: null, retry: false };
    return { v: parseTrends(await r.json().catch(() => null), symbol), retry: false };
  } catch (e) {
    // One request at a time, so nobody was answered in that whole wait: with twelve symbols in the queue the last one waited 34 seconds (V_63).
    if (timedOut(e)) silent = SILENT_MAX;
    return unanswered();
  }
}

/** The latest session of a symbol, or null (unsupported, unreachable, or empty). */
export async function emSession(symbol: string): Promise<EmSession | null> {
  const secid = EM_SECID[symbol];
  if (!secid) return null;
  const hit = cache.get(symbol);
  if (hit && Date.now() - hit.at < (hit.v ? TTL_MS : FAIL_TTL_MS)) return hit.v;
  const job = queue.then(async () => {
    // A good answer is saved; when a request fails, the saved one from the same session still gives the
    // previous close (callers decide whether it's fresh enough to count as live: see `savedAt`).
    let v = await askTrends(secid, symbol);
    if (v) await keepCopy(symbol, v);
    else {
      const saved = kept.get(symbol)?.latest ?? (await getJSON<Kept>(`em:${symbol}`).catch(() => null));
      if (saved && Date.now() - saved.fetchedAt < GOOD_FOR_MS) v = { ...saved, savedAt: saved.fetchedAt };
    }
    cache.set(symbol, { at: Date.now(), v });
    return v;
  });
  queue = job.catch(() => null);
  return job;
}

/* ------------------------------------------------------ US stocks and ETFs */

/*
 * Added Dec 17 2026 when Nasdaq's public API started refusing cloud servers: Eastmoney also has US
 * stocks and ETFs (regular session only, Beijing time stamps). It is the 1-day and 5-day line behind
 * the chart sheet; Finnhub gives the current quote (finnhub.ts) and Nasdaq stays the fallback.
 * Its secid needs the listing market: 105 Nasdaq, 106 NYSE, 107 NYSE Arca / AMEX (most ETFs). An
 * unknown symbol is looked up once by trying them in turn (a wrong market answers with no data) and
 * the answer is kept a month in the store, so the probing happens once per symbol.
 */
const US_MARKETS = ["105", "106", "107"];
/** ETFs we price everywhere (sectors, stand-ins, same-hours ETFs): Arca first. */
const ARCA_FIRST = new Set(["SPY", "DIA", "IWM", "GLD", "SLV", "USO", "FEZ", "EWJ", "EWH", "EWG", "EWU", "EEM", "VXX", "VIXY", "UUP", "TLT", "XLK", "XLC", "XLY", "XLF", "XLI", "XLV", "XLE", "XLB", "XLP", "XLU", "XLRE", "SMH", "IBIT", "VTI", "VOO", "ACWI"]);
const usMarket = new Map<string, string | null>();
const usCache = new Map<string, { at: number; v: EmSession | null }>();

async function findUsMarket(symbol: string): Promise<{ market: string; first?: EmSession } | null> {
  if (usMarket.has(symbol)) {
    const m = usMarket.get(symbol);
    return m ? { market: m } : null;
  }
  const saved = await getJSON<{ m: string; at: number }>(`em:mkt:${symbol}`).catch(() => null);
  if (saved?.m && Date.now() - saved.at < 30 * 86400_000) {
    usMarket.set(symbol, saved.m);
    return { market: saved.m };
  }
  const order = ARCA_FIRST.has(symbol) ? ["107", "105", "106"] : US_MARKETS;
  for (const m of order) {
    const r = await fetchTrends(`${m}.${symbol.replace("-", "_")}`, symbol);
    if (r.v) {
      usMarket.set(symbol, m);
      await setJSON(`em:mkt:${symbol}`, { m, at: Date.now() }).catch(() => {});
      return { market: m, first: r.v };
    }
    if (r.retry) return null; // the service failed, not the market: try again on a later call
  }
  usMarket.set(symbol, null); // not listed there (this instance won't ask again)
  return null;
}

/** A US stock's or ETF's latest `ndays` sessions of minute prices (1 or 5), or null. Same pacing as the indexes. */
export async function emUsSeries(symbol: string, ndays: 1 | 5 = 1): Promise<EmSession | null> {
  if (!/^[A-Z]{1,5}(-[A-Z])?$/.test(symbol)) return null;
  const k = `${symbol}|${ndays}`;
  const hit = usCache.get(k);
  if (hit && Date.now() - hit.at < (hit.v ? TTL_MS : FAIL_TTL_MS)) return hit.v;
  const job = queue.then(async () => {
    const found = await findUsMarket(symbol);
    let v: EmSession | null = null;
    if (found?.first && ndays === 1) v = found.first;
    else if (found) v = await askTrends(`${found.market}.${symbol.replace("-", "_")}`, symbol, ndays);
    usCache.set(k, { at: Date.now(), v });
    if (usCache.size > 300) usCache.delete(usCache.keys().next().value!);
    return v;
  });
  queue = job.catch(() => null);
  return job;
}

/** Tests only. */
export const clearEmCache = () => {
  cache.clear();
  kept.clear();
  usCache.clear();
  usMarket.clear();
  silent = quietUntil = 0;
};
