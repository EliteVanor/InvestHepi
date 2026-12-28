/**
 * Story cards on the page (v19b D10): the pure, browser-safe parts. Which layout a digest gets, the
 * DOM id a card is linked by, a card's member headlines, the stories behind a prediction call, the
 * concept chip's slug, and which call a folded market shows on phones.
 */
import type { Digest, NewsItem } from "../types";
import { CALM_STORIES } from "../reading";
import type { StoryCard } from "./types";

/** Lowercase, accents folded, anything else to "-": "Lãi suất" and "lai suat" share `lai-suat`. */
export function conceptSlug(term: string): string {
  return term
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A concept label as the card shows it: the term alone. The model sometimes writes an explanation into the term
 * ("tariff (a tax on imports)", "yield: what a bond pays"); the explanation goes, and a label still longer than
 * a short term (6+ words or 48+ characters) is dropped (""), since the concept card is where explanations live.
 */
export function conceptTerm(raw: string): string {
  const t = raw
    .replace(/\s*[(（][^)）]*[)）]?/g, "")
    .split(/\s[-–—:]\s|:\s/)[0]
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.,;:]+$/, "");
  return t && t.length < 48 && t.split(" ").length < 6 ? t : "";
}

/** What `/api/concepts` accepts as a slug (what `conceptSlug` makes, capped). */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;
export const CONCEPTS_PER_REQUEST = 10;

/**
 * v19 digests (with story cards or a big picture) get the news-first layout: big picture, stories,
 * markets, predictions. Older digests and rule-based ones keep the v18 layout (owner decision 10).
 */
export function layoutOf(d: Pick<Digest, "stories" | "bigPicture"> | null | undefined): "stories" | "classic" {
  return d && ((d.stories?.length ?? 0) > 0 || (d.bigPicture?.length ?? 0) > 0) ? "stories" : "classic";
}

/** Text cut at a word, with "…", for a preview or an image. */
export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  // Never half of a two-unit character (an emoji).
  const cut = t.slice(0, max - 1).replace(/[\ud800-\udbff]$/, "");
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "")}…`;
}

export interface NewsItemView {
  key: string;
  title: string;
  /** What happened (story) or why it matters (event). */
  detail: string;
  /** Why it matters (the same text as `detail` for an event). */
  why: string;
}

/**
 * The news items of a digest, whichever shape it has: story cards for v19 digests (`stories`), key events
 * for v18 ones. Catch-up's since-last-visit list, the morning email and Ask AI's context read this one choice.
 */
export function newsItemsOf(d: Pick<Digest, "stories" | "analysis"> | null | undefined): NewsItemView[] {
  if (!d) return [];
  if (d.stories?.length) return d.stories.map((c) => ({ key: c.id, title: c.title, detail: c.what, why: c.why }));
  return (d.analysis?.events ?? []).map((e) => ({ key: e.title, title: e.title, detail: e.whyItMatters, why: e.whyItMatters }));
}

/** A rule-based digest that carries the stories without AI: the page shows them where the explained cards would be. */
export const isPlain = (d: Pick<Digest, "stories" | "bigPicture" | "plainStories"> | null | undefined): boolean => layoutOf(d) === "classic" && !!d?.plainStories?.length;

/** V_54: the plain stories below the AI cards of a briefing that has few. Calm shows as many as it has room for. */
export const fillOf = (d: Pick<Digest, "stories" | "plainStories">, calm: boolean) => (d.plainStories ?? []).slice(0, calm ? Math.max(0, CALM_STORIES - (d.stories?.length ?? 0)) : undefined);

/** The element id a story card is rendered with (prediction rows link to it). */
export const storyDomId = (id: string) => `story-${id.replace(/[^A-Za-z0-9_-]/g, "_")}`;

/** The card's member headlines found in the digest's news, in the card's order. */
export function cardMembers(card: Pick<StoryCard, "memberIds">, news: NewsItem[]): NewsItem[] {
  const by = new Map(news.map((n) => [n.id, n]));
  return card.memberIds.flatMap((id) => (by.has(id) ? [by.get(id)!] : []));
}

/**
 * A story's market line shows today's change from the current quote the strip shows (prices agree everywhere);
 * the card's own snapshot (taken when it was explained) only when the page has no quote for the symbol.
 */
export function marketChange(m: { changePct?: number }, quote?: { changePct?: number }): number | undefined {
  const live = quote?.changePct;
  return typeof live === "number" && Number.isFinite(live) ? live : m.changePct;
}

/** The session a quote's change belongs to (V_48): a change without its day says little on a holiday. */
export const moveDay = (q?: { session?: string; history?: [string, number][] }): string | undefined => q?.session ?? q?.history?.[q.history.length - 1]?.[0]?.slice(0, 10);

/**
 * The briefing's provider note ("Fell back after ...", or why the AI failed) is for the admin only: it names
 * models and can carry an error message, and visitors see only generic errors (v19 rows 16-20). Visitors get
 * the separate "AI failed" banner with the rule-based switch.
 */
export function providerNoteFor(d: { providerNote?: string } | null | undefined, admin: boolean): string | null {
  return admin && d?.providerNote ? d.providerNote : null;
}
