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
import { dayIn } from "./dates";
import { addDays, calendarKey, isTradingDay } from "./markets";

const NY = "America/New_York";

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
let restUntil = 0;
let window: { start: number; n: number } = { start: 0, n: 0 };
const perMin = () => Number(process.env.FINNHUB_PER_MIN) || 40;

/** Take one call from this instance's per-minute allowance; false when it's used up or resting after a 429. */
function takeCall(now: number): boolean {
  if (now < restUntil) return false;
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
    const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(code(symbol))}`, { headers: { "X-Finnhub-Token": key }, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (r.status === 429) restUntil = Date.now() + 60_000;
    else if (r.ok) v = parseFinnhubQuote(await r.json().catch(() => null), symbol);
  } catch {}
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
  restUntil = 0;
  window = { start: 0, n: 0 };
}
