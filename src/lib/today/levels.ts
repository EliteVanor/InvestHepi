/** V_42: where an index stands: its highest and lowest close in 52 weeks and its 50 and 200-day averages. Facts about the past, never a signal. Pure. */
import { shift, type Row } from "../long/math";

export interface Levels {
  /** The last close and its day. */
  date: string;
  close: number;
  high?: { date: string; value: number };
  low?: { date: string; value: number };
  avg50?: number;
  avg200?: number;
}

const mean = (rows: Row[]) => rows.reduce((a, [, v]) => a + v, 0) / rows.length;
/** Room for a holiday or two at the start of the year. */
const SLACK_DAYS = 10;
/** A year of closes has about 250; far fewer means the source has holes, and a highest value among holes is no highest value. */
const LEAST_YEAR = 225;

/** From daily closes, oldest first. A part that has too few days is left out. */
export function levelsOf(rows: Row[]): Levels | null {
  const last = rows.at(-1);
  if (!last || !(last[1] > 0)) return null;
  const out: Levels = { date: last[0], close: last[1] };
  if (rows.length >= 50) out.avg50 = mean(rows.slice(-50));
  if (rows.length >= 200) out.avg200 = mean(rows.slice(-200));
  const start = shift(last[0], -12);
  const year = rows.filter(([d]) => d > start);
  const reaches = Date.parse(rows[0][0]) <= Date.parse(start) + SLACK_DAYS * 86_400_000;
  if (reaches && year.length >= LEAST_YEAR) {
    // The latest day at that value.
    const pick = (better: (a: number, b: number) => boolean) => year.reduce((a, r) => (better(r[1], a[1]) || r[1] === a[1] ? r : a));
    const [h, l] = [pick((a, b) => a > b), pick((a, b) => a < b)];
    out.high = { date: h[0], value: h[1] };
    out.low = { date: l[0], value: l[1] };
  }
  return out;
}
