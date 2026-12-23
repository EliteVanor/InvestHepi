/**
 * V_42: the next 24 hours as one line of time: markets opening and closing, releases, rate decisions, Vietnamese dates, results and
 * dividends. Pure and browser-safe: the clock, the exchanges' calendars and the typed-in dates need no network. Every row is an
 * instant, shown on the reader's clock and on the market's own, whose date may differ.
 */
import { minsOf, NY } from "../dates";
import { earlyCloseAt, isProvisional, lateOpenMins } from "../holidays";
import type { HomeId } from "../home-id";
import { HOME_IDS } from "../home-id";
import { homeClock } from "../home-lines";
import { HOME_MARKETS } from "../home-markets";
import { addDays, closeUtc, isTradingDay, localNow, nextTradingDay, openUtc, prevWeekday, zonedToUtc } from "../markets";
import { RELEASE_MARKETS, RELEASES, releasesBetween, type ReleaseId } from "../releases";
import type { CalendarEvent } from "../types";

const HOUR = 3600_000;
/** What has just been is shown too, so that "now" has a place on the line. */
const BACK_MS = 3 * HOUR;
export const AHEAD_MS = 24 * HOUR;

/** A US company's results: before New York opens, after it closes, or a day without an hour. */
export interface ResultsDay {
  symbol: string;
  name: string;
  date: string;
  hour?: "bmo" | "amc";
}
/** The first day a Vietnamese share trades without its right to a dividend. */
export interface DividendDay {
  symbol: string;
  name: string;
  date: string;
  kind: "cash" | "shares" | "bonus";
  amount: number;
}
export type MarkKind = "open" | "close" | "release" | "vn" | "results" | "dividend";
export interface Mark {
  key: string;
  kind: MarkKind;
  /** Null: only the day is known. */
  at: Date | null;
  /** The day and the clock where it happens. */
  date: string;
  tz: string;
  markets: HomeId[];
  importance: 1 | 2 | 3;
  /** An exchange that opens later or closes earlier than usual. */
  off?: true;
  /** The exchange has not confirmed that day yet. */
  expected?: true;
  /** Minutes this opening differs from the one before it on the reader's clock, because the clocks were changed there or here. */
  moved?: number;
  release?: ReleaseId;
  /** The calendar's own title, for `calTitle` and the calendar file. */
  title?: string;
  results?: ResultsDay[];
  dividends?: DividendDay[];
}
export interface Shut {
  market: HomeId;
  opens: Date;
  expected?: true;
}
export interface DayLine {
  past: Mark[];
  next: Mark[];
  /** Things of these days that have no hour. */
  anytime: Mark[];
  open: HomeId[];
  /** Markets that neither trade now nor open in these 24 hours. */
  shut: Shut[];
}

export interface LineAsk {
  now: Date;
  /** The reader's zone. */
  zone: string;
  /** Whose openings and closings. */
  markets?: readonly HomeId[];
  /** Only what matters most: the big releases, and the two markets named in `main`. */
  big?: boolean;
  main?: readonly HomeId[];
  results?: ResultsDay[];
  dividends?: DividendDay[];
  /** Vietnamese dates (vn-events.ts). */
  vn?: CalendarEvent[];
}

const VN = HOME_MARKETS.vn.tz;
/** An instant on the reader's own clock, in minutes after midnight. */
const clockMins = (at: Date, zone: string) => localNow(at, zone).mins;

function movedBy(date: string, tz: string, zone: string): number {
  const before = prevWeekday(date, tz);
  if (lateOpenMins(tz, date) != null || lateOpenMins(tz, before) != null) return 0;
  const d = clockMins(openUtc(date, tz), zone) - clockMins(openUtc(before, tz), zone);
  // Around midnight an hour later reads 23 hours earlier.
  return d > 720 ? d - 1440 : d < -720 ? d + 1440 : d;
}

/** One exchange's openings and closings between two instants. */
function sessions(id: HomeId, from: number, to: number, zone: string, importance: 1 | 2 | 3): Mark[] {
  const { tz } = HOME_MARKETS[id];
  const out: Mark[] = [];
  const last = localNow(to, tz).date;
  for (let date = localNow(from, tz).date; date <= last; date = addDays(date, 1)) {
    if (!isTradingDay(date, tz)) continue;
    const expected = isProvisional(tz, date) ? { expected: true as const } : {};
    const moved = movedBy(date, tz, zone);
    const base = { date, tz, markets: [id], importance };
    out.push({ ...base, key: `open ${id} ${date}`, kind: "open", at: openUtc(date, tz), ...(lateOpenMins(tz, date) != null ? { off: true as const, ...expected } : {}), ...(moved ? { moved } : {}) });
    out.push({ ...base, key: `close ${id} ${date}`, kind: "close", at: closeUtc(date, tz), ...(earlyCloseAt(tz, date) ? { off: true as const, ...expected } : {}) });
  }
  return out.filter((m) => m.at!.getTime() > from && m.at!.getTime() <= to);
}

/** Frankfurt, Paris and Madrid open together: one row. */
function together(marks: Mark[]): Mark[] {
  const by = new Map<string, Mark>();
  for (const m of marks) {
    const k = `${m.kind} ${m.at!.getTime()} ${m.off ?? ""} ${m.expected ?? ""} ${m.moved ?? ""}`;
    const had = by.get(k);
    if (had) had.markets.push(...m.markets);
    else by.set(k, { ...m, markets: [...m.markets] });
  }
  return [...by.values()];
}

/** The day on that clock, as two instants. */
const wholeDay = (date: string, tz: string) => [zonedToUtc(date, 0, tz).getTime(), zonedToUtc(addDays(date, 1), 0, tz).getTime()] as const;

const releaseMark = ({ id, date, at }: ReturnType<typeof releasesBetween>[number]): Mark => ({
  key: `release ${id} ${date}`, kind: "release", at, date, tz: RELEASES[id].tz, markets: [...RELEASE_MARKETS[RELEASES[id].where]], importance: RELEASES[id].importance, release: id, title: RELEASES[id].title,
});

function byDay<X extends { date: string }>(list: X[], key: (x: X) => string): X[][] {
  const by = new Map<string, X[]>();
  for (const x of list) by.set(key(x), [...(by.get(key(x)) ?? []), x]);
  return [...by.values()];
}

/** In order of time; at the same moment the more important first. */
const inOrder = (a: Mark, b: Mark) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0) || b.importance - a.importance || a.key.localeCompare(b.key);

export function dayLine({ now, zone, markets = HOME_IDS, big = false, main = ["us"], results = [], dividends = [], vn = [] }: LineAsk): DayLine {
  const t = now.getTime();
  const [from, to] = [t - BACK_MS, t + AHEAD_MS];
  const marks: Mark[] = together(markets.flatMap((id) => sessions(id, from, to, zone, main.includes(id) ? 3 : 1)));
  // Dates on other clocks can be a day off the reader's: one day more on each side, then by the instant.
  const [d0, d1] = [addDays(now.toISOString().slice(0, 10), -2), addDays(now.toISOString().slice(0, 10), 3)];
  marks.push(...releasesBetween(d0, d1).map(releaseMark));
  for (const e of vn) {
    const clock = e.time?.match(/^(\d{2}:\d{2}) ICT$/)?.[1];
    const at = clock ? zonedToUtc(e.date, minsOf(clock), VN) : e.time === "after close" ? closeUtc(e.date, VN) : null;
    marks.push({ key: `vn ${e.title} ${e.date}`, kind: "vn", at, date: e.date, tz: VN, markets: ["vn"], importance: 2, title: e.title });
  }
  for (const list of byDay(results, (r) => `${r.date} ${r.hour ?? ""}`)) {
    const [{ date, hour }] = list;
    // The hour is not published: results stand at the bell they come before or after.
    const at = !isTradingDay(date, NY) ? null : hour === "bmo" ? openUtc(date, NY) : hour === "amc" ? closeUtc(date, NY) : null;
    marks.push({ key: `results ${date} ${hour ?? ""}`, kind: "results", at, date, tz: NY, markets: ["us"], importance: 2, results: list });
  }
  for (const list of byDay(dividends, (d) => d.date)) {
    if (!isTradingDay(list[0].date, VN)) continue;
    marks.push({ key: `dividend ${list[0].date}`, kind: "dividend", at: openUtc(list[0].date, VN), date: list[0].date, tz: VN, markets: ["vn"], importance: 1, dividends: list });
  }
  const wanted = marks.filter((m) => m.importance === 3 || (!big && m.markets.some((id) => markets.includes(id))));
  const timed = wanted.filter((m) => m.at && m.at.getTime() > from && m.at.getTime() <= to).sort(inOrder);
  const anytime = wanted
    .filter((m) => {
      if (m.at) return false;
      const [a, b] = wholeDay(m.date, m.tz);
      return b > t && a <= to;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || b.importance - a.importance);
  const open = markets.filter((id) => homeClock(id, now).state !== "closed");
  const shut = markets.flatMap((market): Shut[] => {
    const c = homeClock(market, now);
    if (c.state !== "closed" || c.at.getTime() <= to) return [];
    const { tz } = HOME_MARKETS[market];
    // Shut for a day the exchange has only announced as likely.
    let expected = false;
    for (let d = localNow(now, tz).date; d < localNow(c.at, tz).date; d = addDays(d, 1)) expected ||= isProvisional(tz, d);
    return [{ market, opens: c.at, ...(expected ? { expected: true as const } : {}) }];
  });
  return { past: timed.filter((m) => m.at!.getTime() <= t), next: timed.filter((m) => m.at!.getTime() > t), anytime, open, shut };
}

/** The big days after these 24 hours: releases and decisions, `most` of them, up to `days` ahead. */
export function daysAfter(now: Date, { days = 21, most = 6 } = {}): Mark[] {
  const from = now.getTime() + AHEAD_MS;
  const today = now.toISOString().slice(0, 10);
  return releasesBetween(today, addDays(today, days))
    .map(releaseMark)
    .filter((m) => (m.at ? m.at.getTime() > from : wholeDay(m.date, m.tz)[0] > from))
    .slice(0, most);
}

/** When a market was last shut: from its last close to the opening after it. `to` null: it is shut now. */
export function shutTime(id: HomeId, now: Date): { from: Date; to: Date | null; opens: Date } {
  const { tz } = HOME_MARKETS[id];
  const { date } = localNow(now, tz);
  if (isTradingDay(date, tz)) {
    if (now >= closeUtc(date, tz)) return { from: closeUtc(date, tz), to: null, opens: openUtc(nextTradingDay(date, tz), tz) };
    const before = closeUtc(prevWeekday(date, tz), tz);
    return { from: before, to: now >= openUtc(date, tz) ? openUtc(date, tz) : null, opens: openUtc(date, tz) };
  }
  return { from: closeUtc(prevWeekday(date, tz), tz), to: null, opens: openUtc(nextTradingDay(date, tz), tz) };
}
