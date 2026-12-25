/** V_49: one week in numbers. A week runs from Monday to Sunday and is named by its Monday. Pure. */
import type { Row } from "../long/math";
import { addDays, isWeekend } from "../markets";

const weekday = (d: string) => (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7;
export const mondayOf = (date: string): string => addDays(date, -weekday(date));
export const daysOf = (monday: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(monday, i));
/** The last week that is over. New York closes on Friday evening in UTC, so a week is over when Saturday begins there. `today`: the UTC date. */
export const lastWeek = (today: string): string => (isWeekend(today) ? mondayOf(today) : addDays(mondayOf(today), -7));

/** The closes we read go back 400 days: a week needs the one before it, and "one year" a year more. */
export const WEEKS_BACK = 50;
/** The Monday of the week a date in an address belongs to; null when we could know nothing about it. The week that is running can be opened, a later one not. */
export function weekAsked(s: string, today: string): string | null {
  if (!/^\d{4}-\d\d-\d\d$/.test(s)) return null;
  const at = new Date(`${s}T12:00:00Z`);
  if (Number.isNaN(at.getTime()) || at.toISOString().slice(0, 10) !== s) return null;
  const monday = mondayOf(s);
  return monday <= mondayOf(today) && monday >= addDays(mondayOf(today), -7 * WEEKS_BACK) ? monday : null;
}

/** A close more than this many days before the week is no start for it: the market would be compared with another month. (Vietnam's Tet is 9 days.) */
const OLD = 14;

export interface Move {
  /** From the last close before the week to its last close, in percent. Missing: it did not trade, or a close is not known. */
  pct?: number;
  /** The day of that last close. */
  last?: string;
  /** Trading days of the week that are over and have no close here. */
  missing: string[];
  /** Weekdays without trading. */
  shut: string[];
  /** To the same last close from the one a year before it. */
  year?: number;
}

const upTo = (rows: Row[], date: string): Row | undefined => {
  let i = rows.length - 1;
  while (i >= 0 && rows[i][0] > date) i--;
  return rows[i];
};

/** `trades`: does this market trade on a day. `done`: its last finished day. */
export function weekMove(rows: Row[], monday: string, trades: (date: string) => boolean, done: string): Move {
  const days = daysOf(monday).slice(0, 5);
  const have = new Set(rows.map(([d]) => d));
  const out: Move = { missing: days.filter((d) => trades(d) && d <= done && !have.has(d)), shut: days.filter((d) => !trades(d)) };
  const from = upTo(rows, addDays(monday, -1));
  const to = upTo(rows, addDays(monday, 6));
  if (!from || !to || to[0] < monday || from[0] < addDays(monday, -OLD)) return out;
  out.pct = (to[1] / from[1] - 1) * 100;
  out.last = to[0];
  const ago = `${Number(to[0].slice(0, 4)) - 1}${to[0].slice(4)}`;
  const then = upTo(rows, ago);
  // Feb 29 has no day a year before; the last close up to "Feb 29" is the one of Feb 28.
  if (then && then[0] >= addDays(ago.endsWith("02-29") ? ago.replace("02-29", "02-28") : ago, -OLD)) out.year = (to[1] / then[1] - 1) * 100;
  return out;
}

const LEAST_WEEKS = 26;
/** In how many of the (at most 52) weeks before did it move at least as much, up or down? Null when too few are known to say. */
export function weeksLike(rows: Row[], monday: string, pct: number): { k: number; n: number } | null {
  let n = 0;
  let k = 0;
  for (let i = 1; i <= 52; i++) {
    const m = weekMove(rows, addDays(monday, -7 * i), () => true, "").pct;
    if (m === undefined) continue;
    n++;
    if (Math.abs(m) >= Math.abs(pct)) k++;
  }
  return n >= LEAST_WEEKS ? { k, n } : null;
}
