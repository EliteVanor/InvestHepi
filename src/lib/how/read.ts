/** V_48: the record that `/how` shows: the calls made before the open of the three shared sections, one MGET in 5 minutes. No price is asked: calls are graded by the scheduler. */
import { keep } from "../stories/page";
import { LINK_SECTIONS, type LinkSection } from "../stories/link";
import { prefetch, storeDown } from "../store";
import { computeStats, loadCalls, SHARED_CALLS } from "../track";

export interface Row {
  section: LinkSection;
  rate: number;
  low: number;
  high: number;
  base: number;
  calls: number;
  days: number;
}

/** Null: the database refuses, which is not "nothing graded yet". */
export const callRecord = (now = Date.now()): Promise<Row[] | null> =>
  keep("how", now, async () => {
    await prefetch(LINK_SECTIONS.map((s) => SHARED_CALLS[s]));
    const all = await Promise.all(LINK_SECTIONS.map((s) => loadCalls(SHARED_CALLS[s])));
    if (storeDown()) return null;
    return LINK_SECTIONS.flatMap((section, i): Row[] => {
      const d = computeStats(all[i]).categories.pre.direction;
      return d.rate == null || d.low == null || d.high == null || d.base == null ? [] : [{ section, rate: d.rate, low: d.low, high: d.high, base: d.base, calls: d.calls, days: d.n }];
    });
  }).catch(() => null);
