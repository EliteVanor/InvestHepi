/**
 * Yahoo Finance's public endpoints (no key), used carefully. Yahoo rate-limits cloud IPs hard: a
 * burst of ~60 parallel requests from one server gets "429 Too Many Requests" for a few minutes,
 * for every symbol. So:
 *   - prefer the batch "spark" endpoint (up to 20 symbols per request, closes only);
 *   - at most YAHOO_CONCURRENCY requests in flight per server instance;
 *   - after a 429 or a 403, or two requests in a row that no host answered, skip Yahoo entirely for a
 *     cooldown so callers go straight to fallbacks. The same for half a minute after a whole wait in which it answered nobody.
 */
import { dayIn } from "./dates";
import { prevWeekday } from "./markets";
import { PRICE_WAIT_MS, refuses, SourceRest, timedOut } from "./source-rest";
import { USER_AGENT } from "./user-agent";

const HOSTS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];
const YAHOO_CONCURRENCY = 3;
const COOLDOWN_MS = 90_000;
export const SPARK_MAX = 20;

const rest = new SourceRest(COOLDOWN_MS, 2);
let active = 0;
const queue: (() => void)[] = [];

export const yahooCooling = () => rest.on;
/** Tests only. */
export function resetYahoo() {
  rest.clear();
}

async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= YAHOO_CONCURRENCY) await new Promise<void>((r) => queue.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    queue.shift()?.();
  }
}

/** GET a Yahoo path (e.g. "/v8/finance/chart/SPY?range=1d"), trying both hosts. */
export async function yahooJson(path: string, ms = PRICE_WAIT_MS): Promise<unknown> {
  if (yahooCooling()) throw new Error("yahoo: rate-limited, cooling down");
  return slot(async () => {
    let last = "";
    let answered = false;
    const since = Date.now();
    for (const host of HOSTS) {
      if (yahooCooling()) break;
      try {
        const res = await fetch(`https://${host}${path}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(ms) });
        if (refuses(res.status)) {
          rest.refused();
          last = `${host.split(".")[0]} ${res.status}`;
          break; // both hosts share the same per-IP limit
        }
        if (res.status < 500) answered = true;
        if (res.ok) {
          const j = await res.json();
          rest.answered();
          return j;
        }
        last = `${host.split(".")[0]} ${res.status}`;
        if (res.status === 404) break; // unknown symbol: the other host says the same
      } catch (e) {
        last = `${host.split(".")[0]} ${(e as Error).message}`;
        if (timedOut(e)) {
          rest.waitedOut(since);
          throw new Error(`yahoo: ${last}`); // the other host is the same service: a second wait would tell nothing new
        }
      }
    }
    if (answered) rest.answered();
    else if (!yahooCooling()) rest.unanswered();
    throw new Error(`yahoo: ${last || "rate-limited"}`);
  });
}

export interface SparkSeries {
  symbol: string;
  /** [unix seconds, close] pairs, nulls removed, oldest first. */
  points: [number, number][];
  /** Close before the window (for range=1d: the previous session's close). */
  chartPreviousClose?: number;
  /**
   * The close the day's change is measured from, when the reply has it. `fulldayPrice` less `fulldayChange` while those two are
   * about the last point; for indexes they can still be the day before's (Dec 23 2026: the S&P 500 showed +0.20% instead of
   * -0.45%), and then `fulldayPrice` itself is the close before.
   */
  changeFrom?: number;
}

export const isCurrency = (symbol: string) => /=X$/.test(symbol);

const DAY_S = 86_400;
/** A currency trades every weekday: with more days than this between two rows, days are missing. */
const HOLE_S = 5 * DAY_S;
/**
 * The closes of a currency's daily rows, oldest first (V_60). Yahoo's "close" of a finished currency day is that day's first price: on Dec 28
 * 2026 it said 161.91 yen, the day ended at 162.67, and the briefing had the dollar 0.50% up on a flat day. So a day's close is the next
 * row's price, and yesterday's is the one today's change is measured from. The rows stand at midnight in London, 23:00 UTC of the day
 * before in summer: here at noon. A price that stands still for days (the yuan from Dec 18 to 28) is a row nobody filled, and nothing
 * before a hole is kept: "5 days" would be counted across it.
 */
export function currencyDays(rows: [number, number][], last: number, before: number): [number, number][] {
  if (!rows.length || !(last > 0) || !(before > 0)) return [];
  const date = (t: number) => dayIn("Europe/London", t * 1000);
  const noon = (d: string) => Date.parse(`${d}T12:00:00Z`) / 1000;
  const today = date(rows[rows.length - 1][0]);
  const yesterday = prevWeekday(today);
  let since = 0; // when the price that stands now was seen first
  const moving = rows.filter(([t, c], i) => {
    if (!i || c !== rows[i - 1][1]) since = t;
    const until = rows.slice(i).find(([, x]) => x !== c)?.[0] ?? rows[rows.length - 1][0];
    return (t === since || until - since <= HOLE_S) && (!i || date(t) !== date(rows[i - 1][0]));
  });
  // The row before today's has no price after it but today's latest: yesterday's close is known better, an older day's is not known.
  const days = moving.slice(0, -2).map(([t], i): [number, number] => [noon(date(t)), moving[i + 1][1]]);
  const all: [number, number][] = [...days, [noon(yesterday), before], [noon(today), last]];
  let from = all.length - 1;
  while (from > 0 && all[from][0] - all[from - 1][0] <= HOLE_S) from--;
  return all.slice(from);
}

/** Parse a spark response; handles both the flat and the {spark:{result}} shapes. `daily`: rows of one day each. Exported for tests. */
export function parseSpark(j: unknown, daily = false): Map<string, SparkSeries> {
  const out = new Map<string, SparkSeries>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const any = j as any;
  const entries: [string, any][] = any?.spark?.result
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      any.spark.result.map((r: any) => [r.symbol, { ...r.response?.[0]?.meta, timestamp: r.response?.[0]?.timestamp, close: r.response?.[0]?.indicators?.quote?.[0]?.close }])
    : Object.entries(any ?? {});
  for (const [symbol, v] of entries) {
    if (!v || typeof v !== "object") continue;
    const ts: number[] = v.timestamp ?? [];
    const cs: (number | null)[] = v.close ?? [];
    const points: [number, number][] = [];
    ts.forEach((t, i) => {
      const c = cs[i];
      if (c != null && Number.isFinite(c)) points.push([t, c]);
    });
    // A currency's last daily row can be its first price: its two full-day fields always belong together.
    const currency = isCurrency(symbol.toUpperCase());
    const sameDay = points.length > 0 && (currency || Math.abs(v.fulldayPrice / points[points.length - 1][1] - 1) < 0.0015);
    const from = sameDay ? v.fulldayPrice - v.fulldayChange : v.fulldayPrice;
    if (points.length) out.set(symbol.toUpperCase(), { symbol: symbol.toUpperCase(), points: daily && currency ? currencyDays(points, v.fulldayPrice, Number(from.toFixed(6))) : points, chartPreviousClose: v.chartPreviousClose ?? v.previousClose ?? undefined, ...(from > 0 ? { changeFrom: Number(from.toFixed(currency ? 6 : 4)) } : {}) });
  }
  return out;
}

/** Closes for many symbols in as few requests as possible (20 per request). Missing symbols are simply absent. */
export async function yahooSpark(symbols: string[], range: "1d" | "5d" | "1mo" | "3mo" | "1y", interval: "5m" | "15m" | "1d"): Promise<Map<string, SparkSeries>> {
  const uniq = [...new Set(symbols.map((s) => s.toUpperCase()))];
  const out = new Map<string, SparkSeries>();
  const batches: string[][] = [];
  for (let i = 0; i < uniq.length; i += SPARK_MAX) batches.push(uniq.slice(i, i + SPARK_MAX));
  await Promise.all(
    batches.map(async (b) => {
      try {
        const j = await yahooJson(`/v8/finance/spark?symbols=${b.map(encodeURIComponent).join(",")}&range=${range}&interval=${interval}`);
        for (const [k, v] of parseSpark(j, interval === "1d")) out.set(k, v);
      } catch {}
    }),
  );
  return out;
}
