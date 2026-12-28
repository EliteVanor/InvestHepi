/**
 * V_37: the day as a list to listen to. Pure: what is read, in which order and in which language. Predictions are
 * never read out. Numbers of the day are the card's own sentences (vn-day-lines.ts, us-day-lines.ts).
 */
import type { T } from "./i18n/core";
import { CALM_STORIES, type Reading } from "./reading";
import { speechParts } from "./speak";
import type { PlainStory, StoryCard } from "./stories/types";
import { newsItemsOf } from "./stories/view";
import type { Digest } from "./types";

export interface PlayItem {
  /** The part of the page it comes from (`data-place`): a story's id, "hero" or "day". */
  id: string;
  title: string;
  say: { text: string; lang: string }[];
}
export interface PlayPart {
  /** Index in the list. */
  item: number;
  text: string;
  lang: string;
}

/** Every sentence or two of the list, in order. */
export const partsOf = (items: PlayItem[]): PlayPart[] => items.flatMap((it, item) => it.say.flatMap((s) => speechParts(s.text).map((text) => ({ item, text, lang: s.lang }))));

const textLang = (d: Digest) => d.language ?? "en";

function cardItem(c: StoryCard, d: Digest, t: T, lang: string): PlayItem {
  const l = textLang(d);
  // The label is in the reader's language: left out when the story is still in another one.
  return { id: c.id, title: c.title, say: [{ text: [c.title, c.what, l === lang ? `${t("story.why")}: ${c.why}` : c.why].join("\n"), lang: l }] };
}

function plainItem(s: PlainStory, d: Digest, t: T, lang: string): PlayItem {
  const head = d.news.find((n) => n.id === s.headId);
  const title = head?.title ?? s.title;
  // A headline keeps its outlet's language until the briefing has its translation.
  const l = head?.titleOrig ? textLang(d) : d.section === "vn" ? "vi" : "en";
  return { id: s.id, title, say: [{ text: title, lang: l }, { text: s.outlets.length === 1 ? s.outlets[0] : t("story.outlets", { n: s.outlets.length }), lang }] };
}

/** One story as its own list. Null when the briefing no longer has it. */
export function storyItem(d: Digest, id: string, t: T, lang: string): PlayItem | null {
  const card = d.stories?.find((c) => c.id === id);
  if (card) return cardItem(card, d, t, lang);
  const plain = d.plainStories?.find((s) => s.id === id);
  return plain ? plainItem(plain, d, t, lang) : null;
}

export interface DayWords {
  title: string;
  lines: { label: string; text: string[] }[];
}

/** What was on the page when the reader tapped Listen. */
export interface PlaySource {
  digest: Digest;
  reading: Reading;
  lang: string;
  /** The top card's own lines, and their language. */
  top: string[];
  topLang: string;
  /** A line in the reader's language after them. */
  extra?: string;
  day?: DayWords | null;
}

/** "day", or a story's id. */
export const playItems = (what: string, o: PlaySource, t: T): PlayItem[] => (what === "day" ? dayItems(o, t) : [storyItem(o.digest, what, t, o.lang)].filter((x) => x !== null));

/** The words the player needs, for a page that has no dictionary in the browser. */
export const PLAY_WORDS = ["nav.listen", "nav.stop", "play.title", "play.at", "play.prev", "play.next", "play.pause", "play.go", "play.speed", "play.timer", "play.timerOff", "play.min", "play.close", "play.jump", "play.done", "play.noVoice", "play.skipped", "play.failed"] as const;
export const playWords = (t: T): Record<string, string> => Object.fromEntries(PLAY_WORDS.map((k) => [k, t(k)]));

/** A story's own page, part by part: `id`s are the parts' ids on that page. */
export function cardParts(c: StoryCard, t: T, lang: string): PlayItem[] {
  const part = (id: string, title: string, text: string | undefined): PlayItem[] => (text ? [{ id, title, say: [{ text: c.lang === lang ? `${title}\n${text}` : text, lang: c.lang }] }] : []);
  return [...part("what", c.title, c.lang === lang ? c.what : `${c.title}\n${c.what}`), ...part("why", t("story.why"), c.why), ...part("world", t("story.world"), c.world), ...part("watch", t("story.watch"), c.watch)];
}

/** The page from top to bottom, as the chosen way of reading shows it. */
export function dayItems(o: PlaySource, t: T): PlayItem[] {
  const { digest: d, lang, reading } = o;
  const calm = reading === "calm";
  const some = <X>(list: X[]) => (calm ? list.slice(0, CALM_STORIES) : list);
  const hero: PlayItem = { id: "hero", title: t(d.bigPicture?.length ? "story.bigPicture" : "brief.title"), say: [{ text: o.top.join("\n"), lang: o.topLang }, ...(o.extra ? [{ text: o.extra, lang }] : [])] };
  const day: PlayItem[] = o.day?.lines.length && !calm ? [{ id: "day", title: o.day.title, say: [{ text: [o.day.title, ...o.day.lines.map((l) => `${l.label}. ${l.text.join(" ")}`)].join("\n"), lang }] }] : [];
  const items: PlayItem[] = [
    // The home market stands above World's briefing, a tab's own numbers below theirs.
    ...(d.section === "world" ? [...day, hero] : [hero, ...day]),
    ...(d.stories?.length || d.plainStories?.length
      ? some([...(d.stories ?? []).map((c) => cardItem(c, d, t, lang)), ...(d.plainStories ?? []).map((s) => plainItem(s, d, t, lang))])
      : some(newsItemsOf(d)).map((e) => ({ id: e.key, title: e.title, say: [{ text: `${e.title}\n${e.detail}`, lang: textLang(d) }] }))),
  ];
  items.at(-1)!.say.push({ text: t(calm ? "calm.end" : "story.done"), lang });
  return items;
}
