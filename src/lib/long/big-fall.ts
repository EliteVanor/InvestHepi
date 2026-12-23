/** V_40: the index that fell the most, when that is 2% or more in its newest session. Pure and small: the front page asks it on every view. */
export const BIG_FALL = -2;
/** The indexes "The long view" can show (a test keeps this list and series.ts the same). */
export const FALL_INDEXES = ["^VNINDEX.VN", "^GSPC", "^N225", "^KS11", "000001.SS", "^HSI", "^GDAXI", "^FCHI", "^FTSE", "^NSEI"];
const RECENT_MS = 4 * 86_400_000; // a Friday's fall is still the newest one on Monday morning

export function bigFall<Q extends { symbol: string; changePct: number; stale?: boolean; session?: string }>(quotes: Q[], now: number): Q | null {
  const fell = quotes.filter((q) => FALL_INDEXES.includes(q.symbol) && q.changePct <= BIG_FALL && !q.stale && (!q.session || now - Date.parse(q.session) < RECENT_MS));
  return fell.sort((a, b) => a.changePct - b.changePct)[0] ?? null;
}
