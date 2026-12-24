/**
 * V_39: what we already hold about a company: the story cards and headlines that name it, and our model's past calls. Nothing is
 * written by AI here and no source is asked for this company.
 *
 * Cost: one MGET per language and instance every 5 minutes reads the three shared sections (briefing, headline list) and their call
 * stores, for every symbol together, so a crawler walking through companies costs nothing more. While the store refuses, or the
 * lists are old, the sections' feeds are read instead, at most every 15 minutes (`liveWhileStoreDown`), as the front page does.
 */
import { digestKeys, isStaleBriefing, loadDigest } from "../briefings";
import { keeper } from "../day-parts";
import { liveWhileStoreDown, loadHeadlines, newsKey, type LiveNews } from "../headlines";
import { calendarKey, closeUtc, isTradingDay, lastFinishedSession, localDate, openUtc, prevWeekday } from "../markets";
import { isNear24h } from "../quote-view";
import { safeHttpUrl } from "../safe-url";
import { getJSON, prefetch, storeDown, withMemo } from "../store";
import { LINK_SECTIONS, type LinkSection } from "../stories/link";
import { type ShownStep, stepsIn, type ThreadFile, threadsKey } from "../stories/threads";
import { cardMembers } from "../stories/view";
import { SHARED_CALLS, gradeDateOf, horizonOf, loadCalls, rateByDay } from "../track";
import type { Call, Digest, Direction, NewsItem } from "../types";
import { isTip } from "./headline";
import { namesCompany, namesFor } from "./names";
import type { Who } from "./who";

const KEEP_MS = 5 * 60_000;
const NEWS_MAX = 12;
const CALLS_MAX = 20;
/** The day's price boards ("Tỷ giá Vietcombank hôm nay", "Giá vàng hôm nay: PNJ ..."): the company is the source there, not the subject. */
const BOARD = /^(tỷ giá|giá vàng|giá usd|lãi suất)(?=[\s,:])/i;

export interface NamedCard {
  section: LinkSection;
  id: string;
  title: string;
  /** The language the text is in. */
  lang: string;
  at: string;
  outlets: number;
}
export interface NamedNews {
  title: string;
  link: string;
  source: string;
  at: string;
  lang?: string;
  /** Other outlets with the same story. */
  also: string[];
}
export type CallEnd = "right" | "wrong" | "small" | "open" | "closed" | "uncounted";
export interface PastCall {
  date: string;
  week: boolean;
  direction: Direction;
  end: CallEnd;
  pct?: number;
}
export interface StockNews {
  /** Reports since this moment may explain the last move; the rest is older news. */
  since: string;
  /** The session `since` closed. */
  sinceDay: string;
  cards: NamedCard[];
  /** V_47: stories of several days that name it, the one with the newest step first. */
  long: { id: string; steps: ShownStep[] }[];
  /** The store refuses, so nobody could look for them. */
  noDays?: boolean;
  why: NamedNews[];
  older: NamedNews[];
  /** Headlines looked through. 0: nothing could be read. */
  read: number;
}
export interface StockCalls {
  /** The call stores could not be read. */
  down: boolean;
  list: PastCall[];
  /** Up and down calls, counted by day (track.ts): never shown without its size, range and "always up". */
  rate: { n: number; rate: number; low: number; high: number; base: number } | null;
}

/** The close before the last session: what a move of that session is measured from. */
export function moveSince(symbol: string, now: Date): { at: Date; day: string } {
  const key = calendarKey(symbol);
  const today = localDate(key, now);
  const shown = isNear24h(symbol) || !isTradingDay(today, key) || now < openUtc(today, key) ? lastFinishedSession(symbol, now) : today;
  const day = prevWeekday(shown, key);
  return { at: closeUtc(day, key), day };
}

interface Held {
  digests: Partial<Record<LinkSection, Digest>>;
  lists: Partial<Record<LinkSection, LiveNews>>;
  threads: Partial<Record<LinkSection, ThreadFile>>;
  calls: Call[];
  callsDown: boolean;
}
const held = keeper(16);
/** Tests only. */
export const clearStockPage = () => (held.clear(), longOf.clear());

function holdings(lang: string, now: Date): Promise<Held | null> {
  return held.get(lang, now.getTime(), KEEP_MS, () =>
    withMemo(async () => {
      await prefetch([...LINK_SECTIONS.flatMap((s) => [...digestKeys(s, lang), newsKey(s), threadsKey(s)]), ...Object.values(SHARED_CALLS)]);
      const out: Held = { digests: {}, lists: {}, threads: {}, calls: [], callsDown: false };
      await Promise.all(
        LINK_SECTIONS.map(async (s) => {
          const [d, list, threads] = await Promise.all([loadDigest(s, undefined, lang).catch(() => null), loadHeadlines(s).catch(() => null), getJSON<ThreadFile>(threadsKey(s)).catch(() => null)]);
          if (d) out.digests[s] = d;
          if (list) out.lists[s] = list;
          if (threads) out.threads[s] = threads;
        }),
      );
      out.calls = (await Promise.all(Object.values(SHARED_CALLS).map((k) => loadCalls(k).catch(() => [] as Call[])))).flat();
      out.callsDown = !!storeDown();
      return out;
    }),
  );
}

const THREADS_MAX = 3;
/** The steps in the reader's language: one read for a company that has such a story, none for the others. */
const longOf = keeper(200);
function longStories(who: Who, about: (title: string) => boolean, h: Held | null, lang: string, now: Date): Promise<StockNews["long"]> {
  const found = LINK_SECTIONS.flatMap((s) => (h?.threads[s]?.threads ?? []).filter((t) => t.steps.length > 1 && t.steps.some((x) => x.sym?.includes(who.symbol) || about(x.title))).map((t) => ({ s, t })))
    .sort((a, b) => b.t.steps[b.t.steps.length - 1].at.localeCompare(a.t.steps[a.t.steps.length - 1].at))
    // World and the company's own section can tell the same story.
    .filter((x, i, all) => all.findIndex((y) => y.t.steps[0].title === x.t.steps[0].title) === i)
    .slice(0, THREADS_MAX);
  if (!found.length) return Promise.resolve([]);
  return longOf
    .get(`${who.symbol}|${lang}`, now.getTime(), KEEP_MS, () => withMemo(() => Promise.all(found.map(async ({ s, t }) => ({ id: `${s}-${t.id}`, steps: await stepsIn(s, h!.threads[s]!, t.steps, lang, now.getTime()) })))))
    .then((x) => x ?? []);
}

/** The sections whose feeds are read when nothing recent is stored: the company's own market and the world. */
const feedsOf = (symbol: string): LinkSection[] => (symbol.endsWith(".VN") ? ["vn", "world"] : ["us", "world"]);
const toNews = (n: NewsItem, lang?: string): NamedNews | null => {
  const link = safeHttpUrl(n.link);
  return link ? { title: n.title, link, source: n.source, at: n.publishedAt, also: (n.alsoIn ?? []).filter((x) => x !== n.source).slice(0, 4), ...(lang ? { lang } : {}) } : null;
};

export async function stockNews(who: Who, lang: string, now = new Date()): Promise<StockNews> {
  const since = moveSince(who.symbol, now);
  const h = await holdings(lang, now);
  const lists = { ...h?.lists };
  await Promise.all(
    feedsOf(who.symbol).map(async (s) => {
      const live = await withMemo(() => liveWhileStoreDown(s, lists[s] ?? null, now)).catch(() => null);
      if (live) lists[s] = live;
    }),
  );
  const names = namesFor(who);
  const about = (title: string) => namesCompany(title, who, names);
  const cards: NamedCard[] = [];
  // One entry a headline: the briefing's copy first, its title may be translated.
  const seen = new Map<string, { n: NewsItem; lang?: string }>();
  for (const s of LINK_SECTIONS) {
    const d = h?.digests[s];
    const written = s === "vn" ? "vi" : "en";
    for (const n of d?.news ?? []) if (!seen.has(n.id)) seen.set(n.id, { n, lang: n.titleOrig ? d!.language : written });
    if (d && !isStaleBriefing(d, now.getTime()))
      for (const c of d.stories ?? [])
        if (c.markets.some((m) => m.symbol === who.symbol) || about(c.title) || cardMembers(c, d.news).some((n) => about(n.titleOrig ?? n.title)))
          cards.push({ section: s, id: c.id, title: c.title, lang: d.language ?? c.lang, at: c.explainedAt, outlets: c.outlets.length });
    for (const n of lists[s]?.items ?? []) if (!seen.has(n.id)) seen.set(n.id, { n, lang: written });
  }
  const links = new Set<string>();
  const named = [...seen.values()]
    .filter(({ n }) => about(n.titleOrig ?? n.title) && !isTip(n.titleOrig ?? n.title))
    .sort((a, b) => b.n.publishedAt.localeCompare(a.n.publishedAt))
    .flatMap(({ n, lang: l }) => {
      const x = toNews(n, l);
      if (!x || links.has(x.link)) return [];
      links.add(x.link);
      return [{ ...x, dated: !n.undated && !BOARD.test(n.title) }];
    });
  const from = since.at.toISOString();
  const long = await longStories(who, about, h, lang, now);
  const strip = ({ dated: _, ...n }: (typeof named)[number]): NamedNews => n;
  // A headline without a date of its own cannot be placed before or after the move, and a price board explains nothing.
  const isWhy = (n: (typeof named)[number]) => n.dated && n.at >= from;
  return {
    since: from,
    sinceDay: since.day,
    // One story can have its card on World and in its own section.
    cards: cards.sort((a, b) => b.outlets - a.outlets).filter((c, i, all) => all.findIndex((x) => x.id === c.id || x.title === c.title) === i).slice(0, 4),
    long,
    ...(!long.length && storeDown() ? { noDays: true } : {}),
    why: named.filter(isWhy).slice(0, NEWS_MAX).map(strip),
    older: named.filter((n) => !isWhy(n)).slice(0, NEWS_MAX).map(strip),
    read: seen.size,
  };
}

export const endOf = (c: Call): CallEnd =>
  c.closed ? "closed" : c.noLiveBase && c.gradedAt ? "uncounted" : c.expired ? "uncounted" : c.noResult ? "small" : c.correct === undefined ? "open" : c.correct ? "right" : "wrong";

/** What our model said about it in the shared sections. A reader's own set of interests is theirs: its calls are not here. */
export async function stockCalls(symbol: string, lang: string, now = new Date()): Promise<StockCalls> {
  const h = await holdings(lang, now);
  const mine = (h?.calls ?? []).filter((c) => c.ticker === symbol);
  // The same call can stand in two sections' stores (the S&P 500 on World and US).
  const byId = new Map(mine.map((c) => [`${c.id}|${c.direction}`, c]));
  const calls = [...byId.values()].sort((a, b) => b.madeAt.localeCompare(a.madeAt));
  const r = rateByDay(calls.filter((c) => c.correct !== undefined && !c.noLiveBase && c.direction !== "flat"));
  return {
    down: !h || (h.callsDown && !calls.length),
    list: calls.slice(0, CALLS_MAX).map((c) => ({ date: gradeDateOf(c), week: horizonOf(c) === "w", direction: c.direction, end: endOf(c), ...(c.returnPct != null && c.gradedAt ? { pct: c.returnPct } : {}) })),
    rate: r.n && r.rate != null && r.low != null && r.high != null && r.base != null ? { n: r.n, rate: r.rate, low: r.low, high: r.high, base: r.base } : null,
  };
}
