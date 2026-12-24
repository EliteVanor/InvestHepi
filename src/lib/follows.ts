/**
 * V_47: the stories a reader follows. Kept on this device (`ih-follow`) and, when signed in, in the account's settings, so the 07:00
 * email knows them. Pure and small: the page reads it before the first paint. How a story is recognized is in stories/follow-match.ts.
 */
import type { Guard } from "./ls-shape";
import type { LinkSection } from "./stories/link";
import type { Sign } from "./stories/thread";

export const FOLLOW_KEY = "ih-follow";
/** Whether the account has this device's last change ("1"), so that a list changed without a network is not lost. */
export const FOLLOW_SENT = "ih-follow-sent";
export const FOLLOW_MAX = 20;

export interface Follow {
  /** Its thread's id, or the story's own while it has no thread. */
  id: string;
  section: LinkSection;
  title: string;
  lang: string;
  /** The version the reader has seen: anything later is news. */
  seen: string;
  /** What it is recognized by when nothing is stored. */
  sign?: Sign;
}

const ID = /^[\w~-]{1,64}$/;
const words = (v: unknown, most: number) => Array.isArray(v) && v.length <= most && v.every((x) => typeof x === "string" && x.length <= 80);
const isSign = (v: unknown) => {
  const s = v as Partial<Sign> | null;
  return !!s && typeof s === "object" && (s.lang === "en" || s.lang === "vi") && words(s.n, 12) && words(s.w, 24) && (s.p === undefined || words(s.p, 6));
};
/** Also the check of what a browser sends to the account: nothing longer than what the page writes gets through. */
export const isFollows: Guard<Follow[]> = (v): v is Follow[] =>
  Array.isArray(v) &&
  v.length <= FOLLOW_MAX &&
  v.every((x) => {
    const f = x as Partial<Follow> | null;
    return !!f && typeof f === "object" && typeof f.id === "string" && ID.test(f.id) && (f.section === "world" || f.section === "us" || f.section === "vn") && typeof f.title === "string" && f.title.length <= 300 && typeof f.lang === "string" && f.lang.length <= 5 && typeof f.seen === "string" && f.seen.length <= 30 && Number.isFinite(Date.parse(f.seen)) && (f.sign === undefined || isSign(f.sign));
  });
/** Only the known fields. */
export const cleanFollows = (list: Follow[]): Follow[] => list.map(({ id, section, title, lang, seen, sign }) => ({ id, section, title, lang, seen, ...(sign ? { sign: { lang: sign.lang, n: sign.n, w: sign.w, ...(sign.p ? { p: sign.p } : {}) } } : {}) }));

export const keyOf = (f: Pick<Follow, "id" | "section">) => `${f.section}:${f.id}`;
/** Newest first; the oldest make room. */
export const follow = (list: Follow[], f: Follow) => [f, ...unfollow(list, keyOf(f))].slice(0, FOLLOW_MAX);
export const unfollow = (list: Follow[], key: string) => list.filter((x) => keyOf(x) !== key);
/** The reader has seen this story up to `at`. The same list when nothing changes. */
export const seenUpTo = (list: Follow[], key: string, at: string, title?: string) =>
  list.some((x) => keyOf(x) === key && at > x.seen) ? list.map((x) => (keyOf(x) === key && at > x.seen ? { ...x, seen: at, ...(title ? { title } : {}) } : x)) : list;
/** Two devices' lists: every story once, seen as far as either has. */
export function mergeFollows(mine: Follow[], theirs: Follow[]): Follow[] {
  const by = new Map(theirs.map((f) => [keyOf(f), f]));
  const both = mine.map((f) => (by.has(keyOf(f)) && by.get(keyOf(f))!.seen > f.seen ? by.get(keyOf(f))! : f));
  const have = new Set(mine.map(keyOf));
  return [...both, ...theirs.filter((f) => !have.has(keyOf(f)))].slice(0, FOLLOW_MAX);
}
/** The one a card belongs to. */
export const followOf = (list: Follow[], section: string, card: { id: string; thread?: { id: string } }) => list.find((f) => f.section === section && (f.id === card.id || f.id === card.thread?.id));

/** What the server knows about a followed story (GET /api/follows). */
export interface FollowNews {
  key: string;
  /** Its newest steps, oldest first, at most LAST_STEPS; none: not kept any more, or never was. */
  steps: { id: string; at: string; title: string; line: string; lang: string; href: string }[];
}
export const LAST_STEPS = 4;
