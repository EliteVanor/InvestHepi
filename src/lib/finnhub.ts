/**
 * Finnhub's quote endpoint (official API, our own key in FINNHUB_API_KEY): the current price and the
 * previous close for US stocks and ETFs. Added Dec 17 2026 when Nasdaq's public API started refusing
 * cloud servers (HTTP/2 stream reset, HTTP/1.1 hang; production quotes stuck on Dec 15). Nasdaq stays
 * behind it as the fallback.
 *
 * One request per symbol (`/quote?symbol=`): c current price, pc previous close, o/h/l the day's
 * open/high/low, t the time of the last price (unix seconds). Regular session only: no pre-market or
 * after-hours print. No intraday bars: the 1-day line comes from Eastmoney (see chart.ts).
 *
 * Free plan rate limit: the docs name a 30 calls/second ceiling and a 429 when a plan's limit is
 * passed; the per-minute allowance of the free plan wasn't verified (60 a minute is the commonly cited
 * figure). So each server instance keeps to FINNHUB_PER_MIN (default 40) calls a minute, answers are
 * shared for 30 s (failures 15 s), and a 429 rests the source for a minute.
 */
import { PRICE_WAIT_MS, SourceRest, timedOut } from "./source-rest";
import { dayIn, NY } from "./dates";
import { addDays, calendarKey, isTradingDay } from "./markets";
import { safeHttpUrl } from "./safe-url";


export interface FinnhubQuote {
  symbol: string;
  price: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  /** Unix seconds of the last price. */
  asOf: number;
  /** New York date of the session `price` belongs to. */
  session: string;
  /** The session before it (the date of `prevClose`). */
  prevSession: string;
}

/** US stocks and ETFs only: plain tickers, optionally a share class (BRK-B). No indexes, futures, FX or foreign listings. */
export const isFinnhubSymbol = (s: string) => /^[A-Z]{1,5}(-[A-Z])?$/.test(s);
/** Yahoo writes share classes BRK-B; Finnhub writes BRK.B. */
const code = (s: string) => s.replace("-", ".");

/** The trading day before `date` on the symbol's own calendar. */
export function prevTradingDay(date: string, symbol: string): string {
  const cal = calendarKey(symbol);
  let d = addDays(date, -1);
  while (!isTradingDay(d, cal)) d = addDays(d, -1);
  return d;
}

/** Parse a /quote reply. Exported for tests. Finnhub answers an unknown symbol with zeros, not an error. */
export function parseFinnhubQuote(j: unknown, symbol: string): FinnhubQuote | null {
  const q = j as { c?: number; pc?: number; o?: number; h?: number; l?: number; t?: number };
  if (!q || !(Number(q.c) > 0) || !(Number(q.pc) > 0) || !(Number(q.t) > 0)) return null;
  const session = dayIn(NY, q.t! * 1000);
  return { symbol, price: q.c!, prevClose: q.pc!, open: q.o ?? q.c!, high: q.h ?? q.c!, low: q.l ?? q.c!, asOf: q.t!, session, prevSession: prevTradingDay(session, symbol) };
}

const cache = new Map<string, { at: number; v: FinnhubQuote | null }>();
const TTL_MS = 30_000;
const FAIL_TTL_MS = 15_000;
const rest = new SourceRest(60_000, 3);
let window: { start: number; n: number } = { start: 0, n: 0 };
const perMin = () => Number(process.env.FINNHUB_PER_MIN) || 40;

/** What an answer, or none, says about the next call (V_63: a silent Finnhub cost 6 seconds for every eight companies). */
const heard = (r: Response) => (r.status === 429 ? rest.refused() : r.status >= 500 ? rest.unanswered() : rest.answered());
const unheard = (e: unknown, since: number) => (timedOut(e) ? rest.waitedOut(since) : rest.unanswered());

/** Take one call from this instance's per-minute allowance; false when it's used up or resting after a 429. */
function takeCall(now: number): boolean {
  if (rest.on) return false;
  if (now - window.start >= 60_000) window = { start: now, n: 0 };
  if (window.n >= perMin()) return false;
  window.n++;
  return true;
}

/** The current quote of one US stock or ETF, or null (no key, not a US symbol, limit reached, or no answer). */
export async function finnhubQuote(symbol: string): Promise<FinnhubQuote | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key || !isFinnhubSymbol(symbol)) return null;
  const hit = cache.get(symbol);
  const now = Date.now();
  if (hit && now - hit.at < (hit.v ? TTL_MS : FAIL_TTL_MS)) return hit.v;
  if (!takeCall(now)) return hit?.v ?? null;
  let v: FinnhubQuote | null = null;
  try {
    const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(code(symbol))}`, { headers: { "X-Finnhub-Token": key }, cache: "no-store", signal: AbortSignal.timeout(PRICE_WAIT_MS) });
    if (r.ok) v = parseFinnhubQuote(await r.json().catch(() => null), symbol);
    heard(r);
  } catch (e) {
    unheard(e, now);
  }
  cache.set(symbol, { at: Date.now(), v });
  if (cache.size > 400) cache.delete(cache.keys().next().value!);
  return v;
}

/** Many symbols, a few at a time. Missing ones are left out. */
export async function finnhubQuotes(symbols: string[]): Promise<Map<string, FinnhubQuote>> {
  const out = new Map<string, FinnhubQuote>();
  const todo = [...new Set(symbols)].filter(isFinnhubSymbol);
  for (let i = 0; i < todo.length; i += 8) {
    const got = await Promise.all(todo.slice(i, i + 8).map((s) => finnhubQuote(s)));
    for (const q of got) if (q) out.set(q.symbol, q);
  }
  return out;
}

/** Tests only. */
export function clearFinnhub() {
  cache.clear();
  rest.clear();
  window = { start: 0, n: 0 };
}

/** One more read of Finnhub inside the same per-minute allowance; null when it can't be asked or doesn't answer. */
async function ask(path: string): Promise<unknown> {
  const key = process.env.FINNHUB_API_KEY;
  const since = Date.now();
  if (!key || !takeCall(since)) return null;
  try {
    const r = await fetch(`https://finnhub.io/api/v1/${path}`, { headers: { "X-Finnhub-Token": key }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    const j: unknown = r.ok ? await r.json() : null;
    heard(r);
    return j;
  } catch (e) {
    unheard(e, since);
    return null;
  }
}

/** V_39: a US company's name and exchange; false when Finnhub has no company under that symbol (a fund, or nothing); null when it can't say. */
export async function finnhubProfile(symbol: string): Promise<{ name: string; floor?: string; fund?: boolean } | false | null> {
  if (!isFinnhubSymbol(symbol)) return null;
  const j = (await ask(`stock/profile2?symbol=${encodeURIComponent(code(symbol))}`)) as { name?: unknown; exchange?: unknown } | null;
  if (!j || typeof j !== "object") return null;
  if (typeof j.name !== "string" || !j.name.trim()) return false;
  const ex = String(j.exchange ?? "");
  return { name: j.name.trim().slice(0, 80), floor: /NASDAQ/i.test(ex) ? "Nasdaq" : /NEW YORK STOCK/i.test(ex) ? "NYSE" : undefined };
}

export interface EarningsDay {
  date: string;
  hour?: "bmo" | "amc";
  estimate?: number;
}
/** The days a US company reports between two dates, earliest first ([]: Finnhub answers and has none); null: no answer. */
export async function finnhubEarnings(symbol: string, from: string, to: string): Promise<EarningsDay[] | null> {
  if (!isFinnhubSymbol(symbol)) return null;
  const j = (await ask(`calendar/earnings?from=${from}&to=${to}&symbol=${encodeURIComponent(code(symbol))}`)) as { earningsCalendar?: { date?: string; hour?: string; symbol?: string; epsEstimate?: number | null }[] } | null;
  if (!Array.isArray(j?.earningsCalendar)) return null;
  return j.earningsCalendar
    .filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date ?? "") && e.date! >= from && e.date! <= to && (!e.symbol || e.symbol === code(symbol)))
    .sort((a, b) => a.date!.localeCompare(b.date!))
    .map((e) => ({ date: e.date!, ...(e.hour === "bmo" || e.hour === "amc" ? { hour: e.hour } : {}), ...(Number.isFinite(e.epsEstimate) ? { estimate: e.epsEstimate! } : {}) }));
}

/** V_42: everybody who reports between two dates, in one request; `size`: the sales analysts expect, to tell large from small. null: no answer. */
export async function finnhubReporting(from: string, to: string): Promise<(EarningsDay & { symbol: string; size: number })[] | null> {
  const j = (await ask(`calendar/earnings?from=${from}&to=${to}`)) as { earningsCalendar?: { date?: string; hour?: string; symbol?: string; revenueEstimate?: number | null }[] } | null;
  if (!Array.isArray(j?.earningsCalendar)) return null;
  return j.earningsCalendar.flatMap((e) =>
    /^\d{4}-\d{2}-\d{2}$/.test(e.date ?? "") && e.date! >= from && e.date! <= to && e.symbol
      ? [{ symbol: e.symbol.replace(".", "-"), date: e.date!, size: Number(e.revenueEstimate) || 0, ...(e.hour === "bmo" || e.hour === "amc" ? { hour: e.hour as "bmo" | "amc" } : {}) }]
      : [],
  );
}

/** V_39: the company's next earnings date in the coming 100 days; "none": Finnhub answers and has no date; null: no answer. */
export async function finnhubNextEarnings(symbol: string, today: string): Promise<EarningsDay | "none" | null> {
  const days = await finnhubEarnings(symbol, today, addDays(today, 100));
  return days && (days[0] ?? "none");
}

export interface CompanyReport {
  title: string;
  link: string;
  source: string;
  /** ISO. */
  at: string;
}
/** V_39: what the press wrote about a US company between two days, newest first; null: no answer. Many entries only mention it: the caller checks the headline. */
export async function finnhubNews(symbol: string, from: string, to: string): Promise<CompanyReport[] | null> {
  if (!isFinnhubSymbol(symbol)) return null;
  const j = await ask(`company-news?symbol=${encodeURIComponent(code(symbol))}&from=${from}&to=${to}`);
  if (!Array.isArray(j)) return null;
  return (j as { headline?: unknown; url?: unknown; source?: unknown; datetime?: unknown }[])
    .flatMap((n) => {
      const [title, link] = [typeof n.headline === "string" ? n.headline.replace(/\s+/g, " ").trim().slice(0, 300) : "", safeHttpUrl(n.url)];
      return title && link && Number(n.datetime) > 0 ? [{ title, link, source: String(n.source || "Finnhub").slice(0, 60), at: new Date(Number(n.datetime) * 1000).toISOString() }] : [];
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}
