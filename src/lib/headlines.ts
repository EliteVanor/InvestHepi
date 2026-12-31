/**
 * The live headline lists, refreshed with no AI: World, US and Vietnam every 15 minutes by the
 * scheduler tick; an interest set every 30 minutes, but only while someone who follows it has the page
 * open (the page asks /api/news every 5 minutes while visible), and right away when a user signs in
 * or comes back to a list that's gone stale. Nobody looking, no refresh. A briefing keeps the
 * headlines it was written from (its source ids point into its own list); readers see this live list,
 * and "Key" badges match headlines by id.
 *
 *   news:<section>     World, US, Vietnam
 *   news:ib:<hash>     an interest set
 *   news:active        interest sets someone is reading: { <hash>: { at, interests } }
 */
import { MAX_ITEMS_PER_SECTION, type SharedSection } from "./config";
import { SECTION_FEEDS } from "./feeds";
import { fetchFeeds, fetchInterestNews } from "./news";
import { getJSON, getMany, prefetch, releaseLock, setJSON, storeDown, takeLock } from "./store";
import { markBigStory } from "./stories/big";
import { toHeadlines, type Story } from "./stories/cluster";
import type { StoryIndex } from "./stories/cluster";
import { indexKey, indexStories } from "./stories/store";
import type { StoryScope } from "./stories/types";
import { SHARED_SECTIONS, type Interest, type NewsItem, type SectionId } from "./types";

export interface LiveNews {
  at: string;
  items: NewsItem[];
  errors: string[];
}

/** Ticks come about every 15 minutes with some jitter, so "due" is a little under each interval. */
export const SHARED_EVERY_MIN = 15;
export const SET_EVERY_MIN = 30;
const SLACK_MIN = 2;
const SHARED: readonly SharedSection[] = SHARED_SECTIONS;
export const ACTIVE_KEY = "news:active";
/** A set counts as being read for this long after its last /api/news request (the page polls every 5 min). */
export const ACTIVE_MIN = 35;
type Active = Record<string, { at: string; interests: Interest[] }>;

export const newsKey = (section: SectionId, hash?: string) => (section === "interests" ? `news:ib:${hash}` : `news:${section}`);
/** What the tick's headline step reads first: the shared lists (their age says what's due) and who is reading. */
export const headlineStateKeys = () => [...SHARED.map((s) => newsKey(s)), ACTIVE_KEY];

/** Every outlet's copy of a section's (or an interest set's) headlines, before clustering into stories. */
export async function fetchSectionItems(section: SectionId, interests: Interest[] = [], feedMs?: number): Promise<{ items: NewsItem[]; errors: string[] }> {
  return section === "interests" ? fetchInterestNews(interests, SECTION_FEEDS.interests, process.env.FINNHUB_API_KEY, { raw: true, feedMs }) : fetchFeeds(SECTION_FEEDS[section], feedMs);
}

export const storyScope = (section: SectionId, hash?: string): StoryScope => (section === "interests" ? `ib:${hash}` : section);

/**
 * Fetch a section's (or an interest set's) headlines, cluster them into stories (ids carried over in the
 * scope's story index, which this saves) and return one headline per story, newest first, capped, plus
 * every outlet's copy (`raw`) for a story run.
 */
export async function fetchSectionNews(section: SectionId, interests: Interest[] = [], hash?: string, now = new Date(), before?: StoryIndex | null): Promise<{ items: NewsItem[]; errors: string[]; raw: NewsItem[]; stories: Story[] }> {
  const r = await fetchSectionItems(section, interests);
  const stories = await indexStories(storyScope(section, hash), r.items, now, before);
  return { items: toHeadlines(stories).slice(0, MAX_ITEMS_PER_SECTION), errors: r.errors, raw: r.items, stories };
}

/** An undated item (the feed gave no date) keeps the time it was first seen, so it ages instead of looking new on every fetch. */
export function keepFirstSeenTimes(items: NewsItem[], previous: NewsItem[] | undefined): NewsItem[] {
  if (!previous?.length || !items.some((i) => i.undated)) return items;
  const before = new Map(previous.map((i) => [i.id, i.publishedAt]));
  return items.map((i) => (i.undated && before.has(i.id) ? { ...i, publishedAt: before.get(i.id)! } : i));
}

export async function saveHeadlines(key: string, r: { items: NewsItem[]; errors: string[] }, now = new Date()): Promise<void> {
  // A feed outage shouldn't wipe the list: keep the previous items if nothing came back.
  const prev = await getJSON<LiveNews>(key);
  if (!r.items.length && prev?.items.length) return;
  await setJSON(key, { at: now.toISOString(), items: keepFirstSeenTimes(r.items, prev?.items), errors: r.errors.slice(0, 10) } satisfies LiveNews);
}

export const loadHeadlines = (section: SectionId, hash?: string) => getJSON<LiveNews>(newsKey(section, hash));

/** The tick refreshes a shared list every 15 minutes: this long without one and it has stopped. */
const STOPPED_MS = 2 * 3600_000;
/** No feed answered: that is asked again after a minute, not kept as the news of the next quarter hour (V_47). */
export const EMPTY_AGAIN_MS = 60_000;
const liveFetches = new Map<string, Promise<LiveNews | null>>();
/**
 * While Redis refuses, the tick doesn't run, so nothing refreshes the stored lists: a reader's request
 * fetches the section's feeds itself (no AI), at most every 15 minutes per instance (the list is kept in
 * the store's memory copy) and once at a time. The same when the stored list is hours old (the tick has stopped,
 * whatever the reason): an old list must not pass for the live one. Otherwise the stored list is the truth.
 */
export async function liveWhileStoreDown(section: SectionId, stored: LiveNews | null, now = new Date()): Promise<LiveNews | null> {
  if (section === "interests") return stored;
  const age = stored ? now.getTime() - Date.parse(stored.at) : 0;
  // Before the question whether the store is down: that mark ends every minute, and an empty list passed for a good one.
  if (!stored || stored.items.length) {
    if (!storeDown() && age < STOPPED_MS) return stored;
    if (stored && !due(stored, SHARED_EVERY_MIN, now)) return stored;
  } else if (age < EMPTY_AGAIN_MS) return stored;
  const key = newsKey(section);
  const job =
    liveFetches.get(key) ??
    (async () => {
      const r = await fetchSectionNews(section, [], undefined, now);
      await saveHeadlines(key, r, now);
      return getJSON<LiveNews>(key);
    })()
      .catch(() => stored)
      .finally(() => liveFetches.delete(key));
  liveFetches.set(key, job);
  return job;
}

const due = (n: LiveNews | null, everyMin: number, now: Date) => !n || now.getTime() - new Date(n.at).getTime() >= (everyMin - SLACK_MIN) * 60_000;

/**
 * A reader of this interest set is on the page: remember it (at most every 4 minutes) so the tick keeps
 * the set's headlines fresh while they read. Entries older than a day are dropped.
 */
export async function noteReading(hash: string, interests: Interest[], now = new Date()): Promise<void> {
  const active = (await getJSON<Active>(ACTIVE_KEY)) ?? {};
  const cur = active[hash];
  if (cur && now.getTime() - new Date(cur.at).getTime() < 4 * 60_000) return;
  active[hash] = { at: now.toISOString(), interests };
  const dayAgo = now.getTime() - 86_400_000;
  await setJSON(ACTIVE_KEY, Object.fromEntries(Object.entries(active).filter(([, v]) => new Date(v.at).getTime() > dayAgo)));
}

/** Interest sets someone has read in the last 35 minutes. */
export async function readingNow(now = new Date()): Promise<[string, Interest[]][]> {
  const since = now.getTime() - ACTIVE_MIN * 60_000;
  return Object.entries((await getJSON<Active>(ACTIVE_KEY)) ?? {})
    .filter(([, v]) => new Date(v.at).getTime() >= since)
    .map(([h, v]) => [h, v.interests]);
}

/** Refresh one interest set's list if it's 30 minutes old (or missing). One fetch at a time per set. */
export async function refreshSetIfStale(hash: string, interests: Interest[], now = new Date()): Promise<boolean> {
  const key = newsKey("interests", hash);
  if (!due(await getJSON<LiveNews>(key), SET_EVERY_MIN, now)) return false;
  const token = await takeLock(`${key}:busy`, 60);
  if (!token) return false;
  try {
    await saveHeadlines(key, await fetchSectionNews("interests", interests, hash, now), now);
    return true;
  } finally {
    await releaseLock(`${key}:busy`, token).catch(() => {});
  }
}

/** Whether an interest set's list is due (the page then asks again shortly for the refreshed one). */
export async function setStale(hash: string, now = new Date()): Promise<boolean> {
  return due(await getJSON<LiveNews>(newsKey("interests", hash)), SET_EVERY_MIN, now);
}

/** Refresh every list that's due: the shared ones, and the interest sets someone is reading. Returns how many. */
export async function refreshHeadlines(now = new Date()): Promise<number> {
  const jobs: Promise<unknown>[] = [];
  const old = await getMany<LiveNews>(SHARED.map((s) => newsKey(s)));
  const dueNow = SHARED.filter((_, i) => due(old[i], SHARED_EVERY_MIN, now));
  // One command for all their story indexes; nothing else writes one while the tick holds its lock.
  const indexes = dueNow.length ? await getMany<StoryIndex>(dueNow.map((s) => indexKey(s))).catch(() => null) : null;
  for (const [i, s] of dueNow.entries()) {
    const key = newsKey(s);
    jobs.push(
        fetchSectionNews(s, [], undefined, now, indexes ? indexes[i] : undefined).then(async (r) => {
          await saveHeadlines(key, r, now);
          // A new story that 4+ outlets ran within 30 min and has no card: mark it for the scheduler (no AI here).
          await markBigStory(s, r.stories, now).catch(() => false);
        }),
      );
  }
  const reading = await readingNow(now);
  await prefetch(reading.map(([hash]) => newsKey("interests", hash)));
  for (const [hash, interests] of reading) jobs.push(refreshSetIfStale(hash, interests, now).then((ran) => (ran ? undefined : Promise.reject(new Error("not due")))));
  const done = await Promise.allSettled(jobs);
  return done.filter((d) => d.status === "fulfilled").length;
}
