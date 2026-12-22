/** V_37: story cards a reader keeps, on this device only. What is kept is the text as it was, so it outlives the day's list. Pure. */
import type { Guard } from "./ls-shape";
import { cardMembers } from "./stories/view";
import type { Digest, SectionId } from "./types";

export const SAVED_KEY = "ih-cards";
export const SAVED_MAX = 50;
const LINKS = 6;

export interface SavedStory {
  id: string;
  section: SectionId;
  /** The language of the text. */
  lang: string;
  savedAt: string;
  title: string;
  /** A story without AI has only its headline and links. */
  what?: string;
  why?: string;
  links: { source: string; title: string; link: string }[];
}

const str = (v: unknown): v is string => typeof v === "string";
const maybe = (v: unknown) => v === undefined || str(v);
export const isSavedStories: Guard<SavedStory[]> = (v): v is SavedStory[] =>
  Array.isArray(v) &&
  v.every((x) => x && [x.id, x.section, x.lang, x.savedAt, x.title].every(str) && maybe(x.what) && maybe(x.why) && Array.isArray(x.links) && x.links.every((l: Record<string, unknown> | null) => l && [l.source, l.title, l.link].every(str)));

/** The story of this briefing in the form that is kept, or null when it is not there. */
export function toSaved(d: Digest, id: string, now: Date): SavedStory | null {
  const base = { id, section: d.section, savedAt: now.toISOString() };
  const card = d.stories?.find((c) => c.id === id);
  if (card) return { ...base, lang: d.language ?? card.lang, title: card.title, what: card.what, why: card.why, links: cardMembers(card, d.news).slice(0, LINKS).map(({ source, title, link }) => ({ source, title, link })) };
  const s = d.plainStories?.find((x) => x.id === id);
  if (!s) return null;
  const head = d.news.find((n) => n.id === s.headId);
  return { ...base, lang: head?.titleOrig ? (d.language ?? "en") : d.section === "vn" ? "vi" : "en", title: head?.title ?? s.title, links: s.links.slice(0, LINKS).map(({ source, title, link }) => ({ source, title, link })) };
}

export const drop = (list: SavedStory[], id: string) => list.filter((x) => x.id !== id);
/** Newest first; the oldest make room. */
export const keep = (list: SavedStory[], s: SavedStory) => [s, ...drop(list, s.id)].slice(0, SAVED_MAX);
