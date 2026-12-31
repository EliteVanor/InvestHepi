/** V_44: every dated event we know for all markets (releases, rate decisions, Vietnam's dates, days without trading), for the search and the day pages. No request. */
import { officialEvents } from "./calendar";
import { HOME_IDS, type HomeId } from "./home-id";
import { HOME_MARKETS } from "./home-markets";
import { earlyCloseAt, isHoliday, isProvisional, lateOpenAt } from "./holidays";
import { isWeekend } from "./markets";
import type { CalendarEvent } from "./types";
import { vnEvents, vnFuturesExpiry } from "./vn-events";

/** One symbol of each place with a central bank we follow. */
const PLACES = ["^GDAXI", "^N225", "^FTSE", "^KS11"];

export function plannedBetween(from: string, to: string): CalendarEvent[] {
  const all = [...officialEvents(from, to, PLACES).events, ...vnFuturesExpiry(from, to), ...vnEvents(from, to)].filter((e) => e.date >= from && e.date <= to);
  return all.sort((a, b) => a.date.localeCompare(b.date) || b.importance - a.importance);
}

/** Exchanges that do not trade on a weekday, and those that close early or open late. `expected`: not confirmed by the exchange yet. */
export function shutOn(date: string): { shut: { id: HomeId; expected: boolean }[]; early: { id: HomeId; at: string }[]; late: { id: HomeId; at: string }[] } {
  if (isWeekend(date)) return { shut: [], early: [], late: [] };
  const out: ReturnType<typeof shutOn> = { shut: [], early: [], late: [] };
  for (const id of HOME_IDS) {
    const { tz } = HOME_MARKETS[id];
    if (isHoliday(tz, date)) out.shut.push({ id, expected: isProvisional(tz, date) });
    else {
      const at = earlyCloseAt(tz, date);
      if (at) out.early.push({ id, at });
      const opens = lateOpenAt(tz, date);
      if (opens) out.late.push({ id, at: opens });
    }
  }
  return out;
}
