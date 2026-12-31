/**
 * V_49: one week on a page (`/week`): how far each market moved, the stories that kept going, how our model's calls ended, five words and
 * the dates ahead. Nothing here is written by AI except the opening lines (lines.ts), which were made on Saturday. No news request.
 *
 * The numbers come from the daily closes that /today and /day read, and the dates from our own lists, so they are there while the database
 * refuses. Cost: one MGET per week and language in an instance every 30 minutes; one request a day table for gold, oil and a currency, once an hour.
 */
import { keeper } from "../day-parts";
import { dayIn } from "../dates";
import { HOME_IDS, type HomeId } from "../home-id";
import { HOME_MARKETS } from "../home-markets";
import { shared } from "../keep-outside";
import { langInfo } from "../languages";
import type { Row } from "../long/math";
import { addDays, isTradingDay, lastFinishedSession } from "../markets";
import { plannedBetween, shutOn } from "../planned";
import { saidDate, saidKey, type SaidDay } from "../said";
import { endOf, type CallEnd } from "../stock/page";
import { getMany, storeDown } from "../store";
import { LINK_SECTIONS, type LinkSection } from "../stories/link";
import { type ShownStep, stepsIn, type Step, type ThreadFile, threadsKey } from "../stories/threads";
import type { TermId } from "../terms/ids";
import { finishedCloses } from "../today/read";
import { gradeDateOf, rateByDay, SHARED_CALLS } from "../track";
import type { Call, CalendarEvent } from "../types";
import { worldDaily } from "../worldmarket";
import { linesIn, linesKey, type WeekLines } from "./lines-store";
import { daysOf, lastWeek, mondayOf, type Move, weekAsked, weekMove, weeksLike } from "./math";
import { wordsOfWeek } from "./terms";

export { weekAsked } from "./math";
const KEEP_MS = 30 * 60_000;
const HOUR = 3600_000;
/** Stories named per section. */
export const MOST_STORIES = 3;

export interface MarketWeek extends Move {
  id: HomeId;
  like?: { k: number; n: number };
}
export interface PriceWeek extends Move {
  symbol: string;
}
export interface WeekStory extends ShownStep {
  /** Days of the week on which it moved. */
  days: number;
}
export interface DayHeadline {
  date: string;
  section: LinkSection;
  title: string;
  lang: string;
  href: string;
}
export interface PlannedDay {
  date: string;
  events: CalendarEvent[];
  shut: ReturnType<typeof shutOn>["shut"];
  early: ReturnType<typeof shutOn>["early"];
  late: ReturnType<typeof shutOn>["late"];
}
export interface WeekData {
  monday: string;
  over: boolean;
  /** The last finished week: "the newest". */
  newest: string;
  /** The home markets with closes, the reader's own first (`home`). */
  moves: MarketWeek[];
  home: HomeId;
  prices: PriceWeek[];
  lines: { section: LinkSection; lang: string; lines: string[] }[];
  stories: { section: LinkSection; list: WeekStory[] }[];
  /** The first headline of each day, where nothing says more. */
  heads: DayHeadline[];
  /** Days that are over and of which nothing is kept. */
  lost: string[];
  down: boolean;
  calls: { ends: Partial<Record<CallEnd, number>>; n: number; rate: { n: number; rate: number; low: number; high: number; base: number } | null };
  words: TermId[];
  /** From and to of the dates ahead, and the days on which there is something. */
  ahead: { from: string; to: string; days: PlannedDay[] };
}

/** The market of a language's readers: the page is the same for everybody, so it cannot know a market chosen on a device. */
export const homeOf = (lang: string): HomeId => HOME_IDS.find((id) => HOME_MARKETS[id].region === langInfo(lang).locale.slice(-2)) ?? "us";

/** The stories of a section that moved on the most days of the week, then the ones with the most steps, then the newest. Pure. */
export function longest(file: ThreadFile | null, section: LinkSection, monday: string, most = MOST_STORIES): { step: Step; days: number }[] {
  const to = addDays(monday, 6);
  return (file?.threads ?? [])
    .flatMap((t) => {
      const mine = t.steps.filter((s) => (saidDate(section, Date.parse(s.at)) >= monday) && saidDate(section, Date.parse(s.at)) <= to);
      return mine.length ? [{ step: mine[mine.length - 1], days: new Set(mine.map((s) => saidDate(section, Date.parse(s.at)))).size, steps: mine.length }] : [];
    })
    .sort((a, b) => b.days - a.days || b.steps - a.steps || b.step.at.localeCompare(a.step.at))
    .slice(0, most)
    .map(({ step, days }) => ({ step, days }));
}

/** What stands on our lists for these days; a day without anything is left out. */
export function plannedDays(from: string, to: string): PlannedDay[] {
  const events = plannedBetween(from, to);
  const out: PlannedDay[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = { date: d, events: events.filter((e) => e.date === d), ...shutOn(d) };
    if (day.events.length || day.shut.length || day.early.length || day.late.length) out.push(day);
  }
  return out;
}

const held = keeper(120);
const prices = keeper(16);
/** Tests only. */
export const clearWeeks = () => (held.clear(), prices.clear());

const daily = (symbol: string, now: Date): Promise<Row[] | null> =>
  prices.get(symbol, now.getTime(), HOUR, async () => {
    const rows = await shared<Row[]>(`closes:${symbol}`, 3 * HOUR, now.getTime(), async () => ((await worldDaily([symbol])).get(symbol) ?? []).map((b): Row => [dayIn("UTC", b.t * 1000), b.c]), (l) => l.length > 0);
    if (!rows.length) throw new Error("no closes");
    const today = dayIn("UTC", now);
    return rows.filter(([d]) => d < today);
  });

interface Stored {
  said: Map<string, SaidDay>;
  threads: Partial<Record<LinkSection, ThreadFile>>;
  calls: Call[];
  lines: WeekLines | null;
  shown: Partial<Record<LinkSection, WeekStory[]>>;
}
/** Everything the database has about the week, in one MGET (and one more for the stories in the reader's language). Null while it refuses. */
const stored = (monday: string, lang: string, now: Date): Promise<Stored | null> =>
  held.get(`${monday}:${lang}`, now.getTime(), KEEP_MS, async () => {
    const days = daysOf(monday).filter((d) => d <= dayIn("UTC", now));
    const said = LINK_SECTIONS.flatMap((s) => days.flatMap((d) => [saidKey(s, d), saidKey(s, d, lang)]));
    const calls = Object.values(SHARED_CALLS);
    const threads = LINK_SECTIONS.map(threadsKey);
    const got = await getMany<unknown>([...said, ...calls, ...threads, linesKey(monday)]);
    if (storeDown()) throw new Error("store down");
    const out: Stored = { said: new Map(), threads: {}, calls: [], lines: (got[got.length - 1] as WeekLines | null) ?? null, shown: {} };
    for (const s of LINK_SECTIONS)
      for (const d of days) {
        const i = said.indexOf(saidKey(s, d));
        const day = (got[i + 1] ?? got[i]) as SaidDay | null;
        if (day) out.said.set(`${s} ${d}`, day);
      }
    out.calls = got.slice(said.length, said.length + calls.length).flatMap((l) => (Array.isArray(l) ? (l as Call[]) : []));
    LINK_SECTIONS.forEach((s, i) => {
      const file = got[said.length + calls.length + i] as ThreadFile | null;
      if (file) out.threads[s] = file;
    });
    await Promise.all(
      LINK_SECTIONS.map(async (s) => {
        const file = out.threads[s];
        const top = longest(file ?? null, s, monday);
        if (!file || !top.length) return;
        const steps = await stepsIn(s, file, top.map((x) => x.step), lang, now.getTime());
        out.shown[s] = steps.map((x, i) => ({ ...x, days: top[i].days }));
      }),
    );
    return out;
  });

/** The calls whose day was in this week. Pure. */
export function callsOf(all: Call[], monday: string): WeekData["calls"] {
  const to = addDays(monday, 6);
  // The same call can stand in two sections' stores (the S&P 500 on World and US).
  const mine = [...new Map(all.filter((c) => gradeDateOf(c) >= monday && gradeDateOf(c) <= to).map((c) => [`${c.id}|${c.direction}`, c])).values()];
  const ends: WeekData["calls"]["ends"] = {};
  for (const c of mine) ends[endOf(c)] = (ends[endOf(c)] ?? 0) + 1;
  const r = rateByDay(mine.filter((c) => c.correct !== undefined && !c.noLiveBase && c.direction !== "flat"));
  return { ends, n: mine.length, rate: r.n && r.rate != null && r.low != null && r.high != null && r.base != null ? { n: r.n, rate: r.rate, low: r.low, high: r.high, base: r.base } : null };
}

/** How far the markets moved, `home` first, and gold, oil and its currency. */
export async function weekNumbers(monday: string, home: HomeId, now: Date): Promise<Pick<WeekData, "moves" | "prices">> {
  const money = HOME_MARKETS[home].money;
  const others = ["GC=F", "CL=F", ...(money ? [money.symbol] : [])];
  const [closes, ...rows] = await Promise.all([finishedCloses(now), ...others.map((s) => daily(s, now))]);

  const order: HomeId[] = [...new Set<HomeId>([home, "vn", "us", ...HOME_IDS])];
  const moves = order.flatMap((id): MarketWeek[] => {
    const all = closes?.get(id);
    if (!all?.length) return [];
    const { tz, index } = HOME_MARKETS[id];
    const m = weekMove(all, monday, (d) => isTradingDay(d, tz), lastFinishedSession(index, now));
    const like = m.pct === undefined ? null : weeksLike(all, monday, m.pct);
    return [{ id, ...m, ...(like ? { like } : {}) }];
  });
  const priced = others.flatMap((symbol, i): PriceWeek[] => {
    const m = rows[i] && weekMove(rows[i]!, monday, () => true, "");
    return m && m.pct !== undefined ? [{ symbol, ...m, year: undefined }] : [];
  });
  return { moves, prices: priced };
}

/** `home`: the market the reader chose, where we know who reads (the email). */
export async function weekData(monday: string, lang: string, now = new Date(), home = homeOf(lang)): Promise<WeekData> {
  const today = dayIn("UTC", now);
  const newest = lastWeek(today);
  const sunday = addDays(monday, 6);
  const [{ moves, prices: priced }, had] = await Promise.all([weekNumbers(monday, home, now), stored(monday, lang, now)]);

  const past = daysOf(monday).filter((d) => d <= today);
  const heads: DayHeadline[] = [];
  const texts: { text: string; lang: string }[] = [];
  for (const s of LINK_SECTIONS)
    for (const d of past) {
      const day = had?.said.get(`${s} ${d}`);
      if (!day) continue;
      const top = day.stories[0];
      // One story can lead two sections on a day.
      if (top && !heads.some((h) => h.date === d && h.title === top.title)) heads.push({ date: d, section: s, title: top.title, lang: day.lang, href: `/day/${d}?lang=${lang}#${s}-${top.id}` });
    }
  for (const s of LINK_SECTIONS) for (const t of had?.threads[s] ? longest(had.threads[s]!, s, monday, 12) : []) texts.push({ text: `${t.step.title}. ${t.step.line}`, lang: had!.threads[s]!.lang });

  // One story can run in two sections: it stands in the first.
  const told = new Set<string>();
  const stories = LINK_SECTIONS.flatMap((section) => {
    const list = (had?.shown[section] ?? []).filter((x) => !told.has(x.title) && told.add(x.title));
    return list.length ? [{ section, list }] : [];
  });
  const running = monday === mondayOf(today);
  const from = running ? addDays(today, 1) : addDays(monday, 7);
  const to = addDays(monday, 13);
  return {
    monday,
    over: monday <= newest,
    newest,
    home,
    moves,
    prices: priced,
    lines: linesIn(had?.lines ?? null, lang),
    stories,
    heads: heads.sort((a, b) => a.date.localeCompare(b.date)),
    lost: had && had.said.size ? past.filter((d) => d < today && !LINK_SECTIONS.some((s) => had.said.has(`${s} ${d}`))) : [],
    down: !had,
    calls: callsOf(had?.calls ?? [], monday),
    words: wordsOfWeek(plannedBetween(monday, sunday), texts, monday),
    ahead: { from, to, days: plannedDays(from, to) },
  };
}

/** The Monday an address asks for, or the last finished week without one. */
export const weekOr = (asked: string | undefined, now = new Date()): string | null => (asked === undefined ? lastWeek(dayIn("UTC", now)) : weekAsked(asked, dayIn("UTC", now)));
