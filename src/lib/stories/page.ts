/**
 * V_33: what a story's own page (`/s/<section>/<id>`) shows, read from the store: never AI, never a news fetch.
 * Cost: the section's briefing is one MGET per language, kept 5 minutes in this instance, and a story in it costs
 * nothing more; any other id is one read (its card), a hit or a miss kept as long. A card in another language is
 * one more read (its cached translation). A crawler walking ids can't start a model.
 */
import { isStaleBriefing } from "../briefings";
import { multiUser } from "../mode";
import { sectionNow } from "../spare";
import { getJSON, prefetch, storeDown, withMemo } from "../store";
import { cachedCards } from "../translate";
import type { Digest } from "../types";
import { CORRECTIONS_KEY, loadCorrections } from "./corrections";
import { layFixes } from "./fixes";
import type { LinkSection } from "./link";
import { STORY_ID_RE } from "./link";
import { cardKey, loadCards } from "./store";
import { isAlive, type ShownStep, stepsBefore, stepsIn, type ThreadFile, threadsKey } from "./threads";
import { type Sign, signOf } from "./thread";
import type { StoryCard } from "./types";
import { cardMembers } from "./view";

export interface StoryView {
  card: StoryCard;
  /** Still in the section's current briefing. */
  current: boolean;
  /** Its neighbours in that briefing. */
  prev: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  /** `n`: the small number that stands for it in the text (V_48). */
  sources: { source: string; title: string; link: string; n?: number }[];
  past: ThreadView | null;
  /** What the story is recognized by, for a reader who follows it. */
  sign?: Sign;
}
/** V_47: the steps of a story over days. */
export interface ThreadView {
  id: string;
  /** Before the version on this page, oldest first. */
  before: ShownStep[];
  /** The newest step, when the story went on after this version. */
  now: (ShownStep & { alive: boolean }) | null;
}
/** `short`: the card is deleted, but the story's steps are kept for a month. */
export type StoryRead = { kind: "ok"; view: StoryView } | { kind: "short"; step: ShownStep; past: ThreadView } | { kind: "gone" } | { kind: "down" };

/** Public pages exist only where reading needs no password: accounts mode, or no password set. */
export const publicReading = () => multiUser() || !process.env.APP_PASSWORD?.trim();

const KEEP_MS = 5 * 60_000;
const MAX_KEPT = 500;
const kept = new Map<string, { until: number; value: Promise<unknown> }>();

/** One read per key per 5 minutes in this instance; a read that finds the store refusing is not kept. */
export function keep<T>(key: string, now: number, read: () => Promise<T>): Promise<T> {
  const had = kept.get(key);
  if (had && had.until > now) return had.value as Promise<T>;
  if (kept.size >= MAX_KEPT) for (const [k, v] of kept) if (v.until <= now || kept.size >= MAX_KEPT) kept.delete(k);
  const value = withMemo(read).then((v) => {
    if (storeDown()) kept.delete(key);
    return v;
  });
  kept.set(key, { until: now + KEEP_MS, value });
  value.catch(() => kept.delete(key));
  return value;
}
/** Tests only. */
export const resetStoryPages = () => {
  kept.clear();
  left = { n: LOOKUPS.most, at: 0 };
};

/** The section's stored briefing in `lang` (or as written, when no translation is cached). */
export const sectionBriefing = (section: LinkSection, lang: string, now = Date.now()): Promise<Digest | null> => keep(`d:${section}:${lang}`, now, () => sectionNow(section, lang, now));

/** Every correction of the last 30 days: one read in 5 minutes. */
export const allFixes = (now = Date.now()) => keep("fixes", now, () => loadCorrections());

/** The section's stories over days: one read in 5 minutes, whatever the number of stories, languages and pages. */
export const sectionThreads = (section: LinkSection, now = Date.now()): Promise<ThreadFile | null> => keep(`t:${section}`, now, () => getJSON<ThreadFile>(threadsKey(section)).catch(() => null));

/** What came before the version of story `id` written at `at` (its last kept one without `at`), and what came after. */
async function threadOf(section: LinkSection, id: string, at: string | undefined, lang: string, now: number): Promise<{ step: ShownStep; past: ThreadView } | null> {
  const file = await sectionThreads(section, now);
  const t = file?.threads.find((x) => x.steps.some((s) => s.id === id));
  if (!file || !t) return null;
  const mine = [...t.steps].reverse().find((s) => s.id === id)!;
  const newest = t.steps[t.steps.length - 1];
  const before = stepsBefore(t, at ?? mine.at);
  const later = newest.id !== id && newest.at > (at ?? mine.at) ? newest : null;
  const want = [...before, mine, ...(later ? [later] : [])];
  const shown = await keep(`ts:${section}:${id}:${at ?? ""}:${lang}`, now, () => stepsIn(section, file, want, lang, now));
  return { step: shown[before.length], past: { id: t.id, before: shown.slice(0, before.length), now: later ? { ...shown[before.length + 1], alive: isAlive(later, now) } : null } };
}

/** The newest `most` steps of the story `id` belongs to, oldest first. */
export async function threadSteps(section: LinkSection, id: string, lang: string, most: number, now = Date.now()): Promise<ShownStep[] | null> {
  const file = await sectionThreads(section, now);
  const t = file?.threads.find((x) => x.id === id || x.steps.some((s) => s.id === id));
  if (!file || !t) return null;
  return keep(`tl:${section}:${t.id}:${lang}`, now, () => stepsIn(section, file, t.steps.slice(-most), lang, now));
}

/** What the story's own page shows: the card with its past, or what is left of a story whose card is gone. */
export async function readStoryPage(section: LinkSection, id: string, lang: string, now = Date.now()): Promise<StoryRead> {
  const r = await readStory(section, id, lang, now);
  if (r.kind === "down") return r;
  if (r.kind === "ok") {
    const { card, current } = r.view;
    // A story in today's list without a mark has no past: nothing to read for it.
    if (current && !card.thread) return r;
    const t = await threadOf(section, id, card.explainedAt, lang, now).catch(() => null);
    return { kind: "ok", view: { ...r.view, past: t && (t.past.before.length || t.past.now) ? t.past : null } };
  }
  if (!STORY_ID_RE.test(id)) return r;
  const t = await threadOf(section, id, undefined, lang, now).catch(() => null);
  return t ? { kind: "short", ...t } : r;
}

const numbered = (c: StoryCard, id: string) => {
  const n = c.cites?.refs.findIndex((r) => r.id === id) ?? -1;
  return n < 0 ? {} : { n: n + 1 };
};

/**
 * V_62: ids that are not in today's briefing cost a read each, and anybody can make up ids. This instance looks up 60 at once and two more
 * a minute, about 3,000 a day; past that the page says that the story cannot be read right now.
 */
const LOOKUPS = { most: 60, everyMs: 30_000 };
let left = { n: LOOKUPS.most, at: 0 };
function mayLookUp(now: number): boolean {
  const more = Math.floor((now - left.at) / LOOKUPS.everyMs);
  if (more > 0) left = left.n + more >= LOOKUPS.most ? { n: LOOKUPS.most, at: now } : { n: left.n + more, at: left.at + more * LOOKUPS.everyMs };
  if (left.n < 1) return false;
  left.n--;
  return true;
}

export type CardRead = Exclude<StoryRead, { kind: "short" }>;
/** The card alone. */
export async function readStory(section: LinkSection, id: string, lang: string, now = Date.now()): Promise<CardRead> {
  if (!STORY_ID_RE.test(id)) return { kind: "gone" };
  const d = await sectionBriefing(section, lang, now).catch(() => null);
  const cards = d?.stories ?? [];
  // A briefing over a day old is not "today's list": its stories open, marked with their date.
  const fresh = !!d && !isStaleBriefing(d, now);
  const i = cards.findIndex((c) => c.id === id);
  const near = (c?: StoryCard) => (c ? { id: c.id, title: c.title } : null);
  if (d && i >= 0) {
    const members = cardMembers(cards[i], d.news);
    const sign = signOf(members.map((n) => n.titleOrig ?? n.title));
    const sources = members.map((n) => ({ source: n.source, title: n.title, link: n.link, ...numbered(cards[i], n.id) }));
    // The translated briefing's cards keep the language they were written in as `lang`: the text is the briefing's.
    return { kind: "ok", view: { card: { ...cards[i], lang: d.language ?? cards[i].lang }, current: fresh, prev: fresh ? near(cards[i - 1]) : null, next: fresh ? near(cards[i + 1]) : null, sources, past: null, ...(sign ? { sign } : {}) } };
  }
  if (!kept.has(`c:${section}:${id}:${lang}`) && !mayLookUp(now)) return { kind: "down" };
  const card = await keep(`c:${section}:${id}:${lang}`, now, async () => {
    // The card and what the owner corrected, in one MGET.
    await prefetch([cardKey(section, id), CORRECTIONS_KEY]);
    const found = (await loadCards(section, [id], new Date(now)))[id];
    if (!found) return null;
    const [c] = layFixes([found], section, await loadCorrections().catch(() => null));
    if (c.lang === lang) return c;
    const [t] = await cachedCards([c], lang);
    return t.what === c.what ? c : { ...t, lang };
  }).catch(() => null);
  if (!card) return { kind: storeDown() ? "down" : "gone" };
  return { kind: "ok", view: { card, current: false, prev: null, next: fresh ? near(cards[0]) : null, sources: [], past: null } };
}
