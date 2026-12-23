/** Calendar dates in a time zone. Pure (no imports), so both server and browser code use it. */

const formatters = new Map<string, Intl.DateTimeFormat>();

/** YYYY-MM-DD of `at` (a Date or epoch milliseconds) in `timeZone`, e.g. dayIn("Asia/Ho_Chi_Minh"). */
export function dayIn(timeZone: string, at: Date | number = new Date()): string {
  let f = formatters.get(timeZone);
  if (!f) formatters.set(timeZone, (f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })));
  return f.format(at);
}

/** US market days (daily caps, alerts, the calendar) roll over at midnight New York time. */
export const NY = "America/New_York";
export const HANOI = "Asia/Ho_Chi_Minh";
export const DAY_MS = 86_400_000;
/** "14:30" → 870. */
export const minsOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
/** The Hanoi date of a time in epoch seconds (UTC+7 all year). */
export const hanoiDay = (t: number) => new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 10);
/** The UTC date `days` before now. */
export const daysBack = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS).toISOString().slice(0, 10);
