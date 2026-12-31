/**
 * Daily quotes (price, previous close, ~1 month of closes) for the briefings and the strip.
 * Batched to stay under free sources' rate limits:
 *   non-Vietnamese symbols: one Yahoo spark request per 20 symbols, then per-symbol fallbacks
 *     (Yahoo chart, then Nasdaq for US stocks/ETFs/Nasdaq indexes) for anything missing;
 *   Vietnamese symbols (*.VN): one VNDirect request for all of them, then DNSE/Vietcap per symbol.
 */
import { getChart, type Bar } from "./chart";
import { PROXIES, isPercentQuote, priceDigits, symLabel } from "./symbols";
import type { Quote } from "./types";
import { getJSON, setJSON } from "./store";
import { isVnSymbol, pool, vnDaily, vndirectDaily } from "./vnmarket";
import { hasWorldDaily, worldDaily } from "./worldmarket";
import { isCurrency, yahooSpark } from "./yahoo";
import { emSession, hasEastmoney } from "./eastmoney";
import { calendarKey, lastFinishedSession, localNow, prevWeekday, sessionHours, zoneOf } from "./markets";
import { windowBase, windowChange } from "./quote-view";

const day = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);

/** Days of closes a quote keeps: a coin trades every day, and with 30 its month back was never there (V_60). */
const HISTORY_DAYS = 33;

/** Quote from daily bars (oldest first): last close vs the one before. Exported for tests. */
export function quoteFromCloses(symbol: string, points: [number, number][], source: Quote["source"]): Quote | null {
  // One close per calendar day (Yahoo can append today's live point with an intraday timestamp).
  const byDay = new Map<string, number>();
  for (const [t, c] of points) byDay.set(day(t), c);
  const history = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-HISTORY_DAYS) as [string, number][];
  if (history.length < 2) return null;
  const price = history.at(-1)![1];
  const prior = history.at(-2)![1];
  const changePct = ((price - prior) / prior) * 100;
  if (!Number.isFinite(price) || !Number.isFinite(changePct)) return null;
  return { symbol, price, prevClose: prior, changePct, history, source };
}

const fromBars = (symbol: string, bars: Bar[], source: Quote["source"]) => quoteFromCloses(symbol, bars.map((b) => [b.t, b.c]), source);

async function singleQuote(symbol: string): Promise<Quote | null> {
  try {
    if (isVnSymbol(symbol)) {
      const { bars, source } = await vnDaily(symbol, 30);
      return fromBars(symbol, bars, source);
    }
    // World levels: 6 months of daily closes (the 1-month chart keeps only 22, too few for 1M across a holiday).
    const d = await getChart(symbol, hasWorldDaily(symbol) ? "6mo" : "1mo");
    // 1mo charts are hourly; collapse to daily closes. Bars joined to Finnhub's latest closes across a
    // gap keep only the unbroken part, so 5D and 1M aren't measured across missing sessions.
    const bars = d.freshFrom ? d.bars.filter((b) => day(b.t) >= d.freshFrom!) : d.bars;
    const q = quoteFromCloses(symbol, bars.map((b) => [b.t, b.c]), d.source);
    if (!q) return null;
    // An old saved series (every source failed) says so: it must not pass for today's prices.
    return { ...q, ...(d.stale ? { stale: true } : {}), ...(d.closeVia ? { closeVia: d.closeVia } : {}), ...(d.proxy ? { proxy: d.proxy } : {}), ...(d.estimatedVia ? { estimatedVia: d.estimatedVia } : {}), ...(d.dailyOnly ? { dailyOnly: true } : {}) };
  } catch {
    return null;
  }
}

/**
 * Last good quote per symbol, so a briefing built while Yahoo is rate-limiting still shows recent
 * prices (flagged `stale`) instead of empty cards. One small JSON blob; each symbol saved at most every 30 min (V_46: it was 10).
 */
const LAST_KEY = "px:last";
const STALE_MAX_MS = 4 * 86400_000;
/** When each symbol was last saved by this server instance */
const SAVE_EVERY_MS = 30 * 60_000;
const savedAt = new Map<string, number>();

async function rememberAndFill(uniq: string[], got: Map<string, Quote>, allowStale: boolean): Promise<void> {
  if (!allowStale && !got.size) return;
  const now = Date.now();
  const toSave = (q: Quote) => !q.stale && now - (savedAt.get(q.symbol) ?? 0) > SAVE_EVERY_MS;
  // Nothing missing and nothing to save: nothing to read either.
  if (!(allowStale && uniq.some((s) => !got.has(s))) && ![...got.values()].some(toSave)) return;
  const last = (await getJSON<Record<string, Quote & { at: number }>>(LAST_KEY).catch(() => null)) ?? {};
  if (allowStale) {
    for (const s of uniq) {
      const q = last[s];
      if (!got.has(s) && q && now - q.at < STALE_MAX_MS) got.set(s, { ...q, stale: true });
    }
  }
  const fresh = [...got.values()].filter(toSave);
  if (!fresh.length) return;
  for (const q of fresh) {
    last[q.symbol] = { ...q, at: now };
    savedAt.set(q.symbol, now);
  }
  // Keep the blob small: the 400 most recently updated symbols.
  const kept = Object.fromEntries(Object.entries(last).sort((a, b) => b[1].at - a[1].at).slice(0, 400));
  await setJSON(LAST_KEY, kept).catch(() => {});
}

/**
 * Quotes for many symbols. `allowStale` (default) fills gaps from the last good copy; grading turns it
 * off. `remember: false` skips the last-good store entirely (no read, no write): the current-quote
 * module's hot path (/api/quotes, /api/chart) never touches Redis.
 */
export async function getQuotes(symbols: string[], opts: { allowStale?: boolean; remember?: boolean } = {}): Promise<Quote[]> {
  const uniq = [...new Set(symbols.map((s) => s.toUpperCase()))];
  const vn = uniq.filter(isVnSymbol);
  const other = uniq.filter((s) => !isVnSymbol(s));
  const got = new Map<string, Quote>();
  await Promise.all([
    (async () => {
      if (!other.length) return;
      const sp = await yahooSpark(other, "3mo", "1d"); // 1M needs the close on or before the same date a month back
      for (const [s, v] of sp) {
        const q = quoteFromCloses(s, v.points, "yahoo");
        if (q) got.set(s, q);
      }
    })(),
    (async () => {
      if (!vn.length) return;
      const m = await vndirectDaily(vn, 30).catch(() => new Map<string, Bar[]>());
      for (const [s, bars] of m) {
        const q = fromBars(s, bars, "vndirect");
        if (q) got.set(s, q);
      }
    })(),
  ]);
  // A currency Yahoo missed days of (the yuan) keeps its own two latest closes; the days before them come from VNDirect.
  const short = [...got.values()].filter((q) => isCurrency(q.symbol) && q.source === "yahoo" && q.history.length < 6 && hasWorldDaily(q.symbol));
  if (short.length) {
    const world = await worldDaily(short.map((q) => q.symbol)).catch(() => new Map<string, Bar[]>());
    for (const q of short) {
      const before = (world.get(q.symbol) ?? []).map((b): [string, number] => [day(b.t), b.c]).filter(([d]) => d < q.history[0][0]);
      got.set(q.symbol, { ...q, history: [...before, ...q.history].slice(-HISTORY_DAYS) });
    }
  }
  const missing = uniq.filter((s) => !got.has(s));
  // Real world levels (VNDirect daily) for Yahoo-only indexes, futures and FX: one request per table,
  // which the per-symbol fallbacks below then read from cache.
  if (missing.some(hasWorldDaily)) await worldDaily(missing.filter(hasWorldDaily)).catch(() => null);
  // Per-symbol fallbacks, bounded: a rate-limited minute shouldn't fan out into dozens of requests.
  const filled = await pool(missing.slice(0, 40), 4, singleQuote);
  filled.forEach((q) => q && got.set(q.symbol, q));
  // Yahoo-only symbols (indexes, futures, FX): a tracking ETF priced by Nasdaq beats a stale price.
  const proxied = uniq.filter((s) => !got.has(s) && PROXIES[s]);
  if (proxied.length) {
    const px = await pool(proxied, 3, async (s) => ({ s, q: got.get(PROXIES[s]) ?? (await singleQuote(PROXIES[s])) }));
    for (const { s, q } of px) if (q && !q.stale) got.set(s, { ...q, symbol: s, proxy: PROXIES[s] });
  }
  if (opts.remember !== false) await rememberAndFill(uniq, got, opts.allowStale !== false);
  return uniq.map((s) => got.get(s)).filter((q): q is Quote => q != null);
}

/**
 * Daily sources post a session's close hours later (Nasdaq's history in the evening, VNDirect's world
 * closes the next morning), so briefings and predictions would describe Friday when Monday has closed.
 * For each quote whose latest bar is older than the latest finished session on its exchange, take that
 * close from an intraday series: Eastmoney (indexes, WTI) or the 1-day chart's last regular-session bar
 * (US stocks and ETFs). Grading doesn't use this: it waits for the official daily close.
 */
export async function freshenQuotes(quotes: Quote[], now = new Date()): Promise<Quote[]> {
  // An ETF stand-in's history is the ETF's, so its latest close comes from the ETF's own series.
  const lagging = quotes.filter((q) => !q.stale && !isVnSymbol(q.symbol) && (q.history.at(-1)?.[0] ?? "") < lastFinishedSession(q.symbol, now, q.proxy));
  if (!lagging.length) return quotes;
  const fixed = new Map<string, Quote>();
  await pool(lagging.slice(0, 48), 4, async (q) => {
    const want = lastFinishedSession(q.symbol, now, q.proxy);
    const last = q.history.at(-1)!;
    const tz = calendarKey(q.symbol, q.proxy);
    const close = await latestClose(q.proxy ?? q.symbol, want).catch(() => null);
    if (!close) return;
    // Eastmoney's previous close must match ours when both are for the same day (a mislabeled series is caught here),
    // and no fill may move more than 25% from our last close (a broken print, not a market move).
    if (close.prev != null && last[0] === prevWeekday(want, tz) && Math.abs(close.prev / last[1] - 1) > 0.003) return;
    if (Math.abs(close.value / last[1] - 1) > 0.25) return;
    const prevClose = last[0] === prevWeekday(want, tz) ? last[1] : (close.prev ?? last[1]);
    fixed.set(q.symbol, { ...q, price: close.value, prevClose, changePct: ((close.value - prevClose) / prevClose) * 100, history: [...q.history, [want, close.value] as [string, number]].slice(-HISTORY_DAYS), closeVia: close.via });
  });
  return quotes.map((q) => fixed.get(q.symbol) ?? q);
}

/** A finished session's close from an intraday series: { value, prev (that series' previous close), via }. */
async function latestClose(symbol: string, want: string): Promise<{ value: number; prev?: number; via: string } | null> {
  // Oil and gold futures use CME's calendar (Globex trades on Thanksgiving), not NYSE's: Eastmoney's previous close on the
  // Friday after is Thursday's shortened session.
  const tz = calendarKey(symbol);
  if (hasEastmoney(symbol)) {
    const em = await emSession(symbol);
    if (em?.session === want) return { value: em.last, prev: em.preClose, via: "eastmoney" };
    // A newer session is under way: its previous close is the one we want.
    if (em && em.session > want && prevWeekday(em.session, tz) === want) return { value: em.preClose, via: "eastmoney" };
  }
  if (hasWorldDaily(symbol)) return null; // index levels: only Eastmoney is trusted for these
  // US stocks and ETFs: the same provider's 1-day bars, so the series matches the daily history by
  // construction (Nasdaq's intraday "previous close" field isn't reliable enough to check against).
  // Only bars inside the wanted session's regular hours count: no after-hours print, no guessing.
  const d = await getChart(symbol, "1d");
  if (d.dailyOnly || d.proxy || d.estimatedVia) return null;
  // An early close (13:00 on the day after US Thanksgiving) ends the session then: later prints are after hours.
  const { open, close } = sessionHours(tz, want);
  const inSession = d.bars.filter((b) => {
    const l = localNow(b.t * 1000, zoneOf(tz));
    return l.date === want && l.mins >= open && l.mins <= close;
  });
  return inSession.length ? { value: inSession.at(-1)!.c, via: d.source } : null;
}

export function quotesAsText(quotes: Quote[]): string {
  if (!quotes.length) return "(price data unavailable)";
  return quotes
    .map((q) => {
      const wk = windowChange(q.history, q.price, "5d") ?? NaN;
      const mo = windowChange(q.history, q.price, "1mo") ?? NaN;
      const f = (n: number) => (isNaN(n) ? "n/a" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`);
      const name = symLabel(q.symbol);
      const label = `${q.symbol}${name !== q.symbol && !q.symbol.endsWith(".VN") ? ` (${name})` : ""}`;
      return `${label}: ${levelText(q)}${q.stale ? " [stale, from an earlier fetch]" : ""} (last session ${f(q.changePct)}, 5d ${f(wk)}, 1mo ${f(mo)})`;
    })
    .join("\n");
}

export const macroLabel = (symbol: string) => symLabel(symbol);

/**
 * How a price is shown to the AI, with the session it belongs to: a real level, a real level carried
 * forward by a same-hours ETF (marked ≈), or "level unknown" when only an ETF's price exists.
 */
export function levelText(q: Quote): string {
  const px = (v: number) => v.toFixed(priceDigits(q.symbol, v) ?? 2);
  const date = q.history.at(-1)?.[0];
  const prevDate = q.history.at(-2)?.[0];
  if (q.proxy) return `level unknown [${q.proxy} ETF, % moves only]`; // what that means is a rule in both prompts, said once
  if (q.estimatedVia) return `≈${px(q.price)} [estimate for the ${date} session: the ${prevDate} official close ${px(q.prevClose)} moved with the ${q.estimatedVia} ETF; say "about"]`;
  return `${px(q.price)}${date ? ` [${q.dailyOnly || q.closeVia ? "close of " : "as of "}${date}]` : ""}`;
}
/** Names for the AI, where the short UI label is ambiguous ("Dollar" was read as USD/VND). */
const PROMPT_NAMES: Record<string, string> = { "DX-Y.NYB": "US dollar index (DXY, vs euro, yen etc.; not USD/VND)", "^TNX": "US 10-year Treasury yield (%)" };
const promptName = (s: string) => PROMPT_NAMES[s] ?? macroLabel(s);

export function macroAsText(quotes: Quote[], wanted: string[] = []): string {
  // Say what's missing, so the model doesn't fill the gap from memory or from a look-alike row.
  const missing = wanted.filter((s) => !quotes.some((q) => q.symbol === s)).map((s) => `${promptName(s)}: unavailable today (don't guess it)`);
  if (!quotes.length) return missing.length ? missing.join("\n") : "(macro data unavailable)";
  return [...quotes
    .map((q) => {
      const h = q.history;
      const wk = windowChange(h, q.price, "5d") ?? NaN;
      const f = (n: number) => (isNaN(n) ? "n/a" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`);
      // Yields move in basis points, not percent of themselves (5.10% → 5.15% is +5 bp, not "+1.0%").
      if (isPercentQuote(q.symbol)) {
        const bp = (d: number) => (Number.isFinite(d) ? `${d >= 0 ? "+" : ""}${Math.round(d * 100)} bp` : "n/a");
        const back = windowBase(h, "5d") ?? NaN;
        return `${promptName(q.symbol)}: ${levelText(q)} (1d ${bp(q.price - q.prevClose)}, 5d ${bp(q.price - back)})`;
      }
      if (!q.proxy) return `${promptName(q.symbol)}: ${levelText(q)} (1d ${f(q.changePct)}, 5d ${f(wk)})`;
      // e.g. USO ~145 is not "oil at $145", UUP ~29.5 is not the dollar index (or USD/VND).
      const note = q.symbol === "^VIX" ? "the VIXY futures ETF: direction only, it moves less than the VIX itself" : `${q.proxy} ETF, % moves only`;
      return `${promptName(q.symbol)}: level unknown [${note}] (1d ${f(q.changePct)}, 5d ${f(wk)})`;
    }), ...missing]
    .join("\n");
}
