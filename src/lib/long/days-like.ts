/** V_40: "days like this": how often in the year before an index moved as much as in this session. One cached read of daily closes (the tables every index already uses), no database command. */
import { inTime, keeper } from "../day-parts";
import { isVnSymbol, vndirectDaily } from "../vnmarket";
import { hasWorldDaily, worldDaily } from "../worldmarket";
import { likeToday, type LikeToday, type Row } from "./math";

/** A year of sessions and the one before it, with room for the holidays. */
const DAYS = 400;
const MOST_MS = 4000;
/** Closes change once a day: one read per index and session. */
const kept = keeper(200);
const KEEP_MS = 6 * 3600_000;
/** Tests only. */
export const clearDaysLike = kept.clear;

/** Null: too few days, a day that hardly moved, or no answer in time. The sentence is left out then. */
export async function daysLike(symbol: string, session: string, pct: number): Promise<LikeToday | null> {
  const read = isVnSymbol(symbol) ? vndirectDaily : hasWorldDaily(symbol) ? worldDaily : null;
  if (!read) return null;
  const closes = kept.get(`${symbol}|${session}`, Date.now(), KEEP_MS, async () => {
    const bars = (await read([symbol], DAYS)).get(symbol);
    if (!bars) throw new Error("no closes");
    return bars;
  });
  const bars = await inTime(closes, MOST_MS);
  return bars ? likeToday(bars.map((b): Row => [new Date(b.t * 1000).toISOString().slice(0, 10), b.c]), session, pct) : null;
}
