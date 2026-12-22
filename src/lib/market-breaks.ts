/** The next days an exchange is closed or closes early, for the "Up next" card. Apart from holidays.ts, which the first screen loads. */
import { earlyCloseAt, isHoliday, isProvisional } from "./holidays";

export interface MarketBreak {
  /** First and last closed weekday, and the next trading day. */
  from: string;
  to: string;
  opens: string;
  provisional: boolean;
}
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const weekend = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() % 6 === 0;
/** Readers plan around a long break (Tết), a single day matters only when it is near. */
const SHORT_AHEAD = 14;
const LONG_AHEAD = 60;
const LONG = 3;

/** The exchange's next closures from `today` on, at most two: one day within two weeks, a break of 3 or more weekdays within two months. A break that has begun shows what is left of it. */
export function nextBreaks(tz: string, today: string): MarketBreak[] {
  const out: MarketBreak[] = [];
  for (let i = 0; i <= LONG_AHEAD; i++) {
    const from = addDays(today, i);
    if (!isHoliday(tz, from)) continue;
    const days = [from];
    let next = addDays(from, 1);
    for (; weekend(next) || isHoliday(tz, next); next = addDays(next, 1)) if (!weekend(next)) days.push(next);
    if (i <= SHORT_AHEAD || days.length >= LONG) out.push({ from, to: days[days.length - 1], opens: next, provisional: days.some((d) => isProvisional(tz, d)) });
    if (out.length === 2) break;
    i = Math.round((Date.parse(next) - Date.parse(today)) / 86_400_000) - 1;
  }
  return out;
}

/** The next early close within two weeks: its date and local time. */
export function nextEarlyClose(tz: string, today: string): { date: string; at: string } | null {
  for (let i = 0; i <= SHORT_AHEAD; i++) {
    const date = addDays(today, i);
    const at = earlyCloseAt(tz, date);
    if (at) return { date, at };
  }
  return null;
}

/** Every closing day and early close of the exchange from `today` on, as far as its calendar goes (a calendar file). */
export function closingDays(tz: string, today: string): { date: string; at?: string; provisional: boolean }[] {
  const last = `${Number(today.slice(0, 4)) + 1}-12-31`;
  const out: { date: string; at?: string; provisional: boolean }[] = [];
  for (let date = today; date <= last; date = addDays(date, 1)) {
    const at = earlyCloseAt(tz, date);
    if (at || isHoliday(tz, date)) out.push({ date, ...(at ? { at } : {}), provisional: isProvisional(tz, date) });
  }
  return out;
}
