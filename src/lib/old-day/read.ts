/**
 * V_44: one calendar day on a page (`/day/<date>`): what each section said (said.ts), what the markets did that day and since, how our
 * model's calls for that day ended, how the stories went on, and what was or is planned. No AI and no news request.
 *
 * Cost: one MGET per day, language and instance every 5 minutes. The closes are the ones /today reads once an hour.
 */
import { inTime, keeper } from "../day-parts";
import { dayIn } from "../dates";
import { DAYS_BACK, dayInReach } from "../find/days";
import { HOME_IDS, type HomeId } from "../home-id";
import { HOME_MARKETS } from "../home-markets";
import type { Row } from "../long/math";
import { addDays, isTradingDay } from "../markets";
import { plannedBetween, shutOn } from "../planned";
import { saidKey, type SaidDay } from "../said";
import { endOf, type CallEnd } from "../stock/page";
import { getMany, storeDown } from "../store";
import { LINK_SECTIONS, type LinkSection } from "../stories/link";
import { indexCloses } from "../today/read";
import { gradeDateOf, horizonOf, SHARED_CALLS } from "../track";
import type { Call, CalendarEvent, Direction } from "../types";

const KEEP_MS = 5 * 60_000;
const CLOSES_MS = 6000;
/** A story is followed this many days. */
const AFTER = 3;

export interface Move {
  id: HomeId;
  /** The change on that day; missing when the exchange was closed or the close is not known. */
  day?: number;
  shut?: true;
  /** From that day's close (or the last one before it) to `until`'s. */
  since?: number;
  until?: string;
}
export interface DayCall {
  ticker: string;
  week: boolean;
  direction: Direction;
  end: CallEnd;
  pct?: number;
}
export interface OldDay {
  date: string;
  /** Still to come everywhere. */
  ahead: boolean;
  said: { section: LinkSection; day: SaidDay; later: Record<string, { date: string; text: string; lang: string }> }[];
  /** The store refused: "nothing stored" would not be true. */
  down: boolean;
  moves: Move[];
  calls: DayCall[];
  planned: CalendarEvent[];
  shut: ReturnType<typeof shutOn>["shut"];
  early: ReturnType<typeof shutOn>["early"];
}

/** The date in an address, or null when it is no day we could know anything about. */
export const dayAsked = (s: string, now = new Date()): string | null => (dayInReach(s, dayIn("UTC", now)) ? s : null);
export const OLDEST = DAYS_BACK;

/** How the index moved on a day and since. Pure. */
export function moveOf(id: HomeId, rows: Row[], date: string): Move {
  let at = rows.length - 1;
  while (at >= 0 && rows[at][0] > date) at--;
  if (at < 0) return { id };
  const [d, close] = rows[at];
  const last = rows[rows.length - 1];
  const on = d === date;
  return {
    id,
    ...(on && at > 0 ? { day: (close / rows[at - 1][1] - 1) * 100 } : {}),
    ...(!on && !isTradingDay(date, HOME_MARKETS[id].tz) ? { shut: true as const } : {}),
    // A trading day without its close yet has no "since".
    ...(last[0] > date ? { since: (last[1] / close - 1) * 100, until: last[0] } : {}),
  };
}

/** What a later day added to a story: its last words with the day they were first said, when they are not the same ones. Pure. */
export function laterOf(day: SaidDay, after: { date: string; day: SaidDay }[]): Record<string, { date: string; text: string; lang: string }> {
  const out: Record<string, { date: string; text: string; lang: string }> = {};
  for (const s of day.stories)
    for (const a of after) {
      const next = a.day.stories.find((x) => x.id === s.id);
      if (next?.what && next.what !== (out[s.id]?.text ?? s.what) && a.day.lang === day.lang) out[s.id] = { date: a.date, text: next.what, lang: a.day.lang };
    }
  return out;
}

const held = keeper(120);
/** Tests only. */
export const clearOldDays = held.clear;

export function oldDay(date: string, lang: string, now = new Date()): Promise<OldDay | null> {
  return held.get(`${date}:${lang}`, now.getTime(), KEEP_MS, async () => {
    // Tokyo is the first of our markets to reach a new day.
    const ahead = date > dayIn("Asia/Tokyo", now);
    const { shut, early } = shutOn(date);
    const out: OldDay = { date, ahead, said: [], down: false, moves: [], calls: [], planned: plannedBetween(date, date), shut, early };
    if (ahead) return out;
    const days = Array.from({ length: AFTER + 1 }, (_, i) => addDays(date, i));
    const keys = LINK_SECTIONS.flatMap((s) => days.flatMap((d) => [saidKey(s, d), saidKey(s, d, lang)]));
    const calls = Object.values(SHARED_CALLS);
    const [got, closes] = await Promise.all([getMany<unknown>([...keys, ...calls]), inTime(indexCloses(now), CLOSES_MS)]);
    const read = (s: LinkSection, d: string) => {
      const i = keys.indexOf(saidKey(s, d));
      return ((got[i + 1] ?? got[i]) as SaidDay | null) ?? null;
    };
    for (const section of LINK_SECTIONS) {
      const day = read(section, date);
      if (day) out.said.push({ section, day, later: laterOf(day, days.slice(1).flatMap((d) => (read(section, d) ? [{ date: d, day: read(section, d)! }] : []))) });
    }
    out.down = !!storeDown() && !out.said.length;
    if (closes) out.moves = HOME_IDS.flatMap((id) => (closes.get(HOME_MARKETS[id].index)?.length ? [moveOf(id, closes.get(HOME_MARKETS[id].index)!, date)] : []));
    const byId = new Map(got.slice(keys.length).flatMap((l) => (Array.isArray(l) ? (l as Call[]) : [])).filter((c) => gradeDateOf(c) === date).map((c) => [`${c.id}|${c.direction}`, c]));
    out.calls = [...byId.values()].map((c) => ({ ticker: c.ticker, week: horizonOf(c) === "w", direction: c.direction, end: endOf(c), ...(c.returnPct != null && c.gradedAt ? { pct: c.returnPct } : {}) }));
    return out;
  });
}
