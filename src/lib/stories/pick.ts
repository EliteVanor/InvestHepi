/**
 * What goes to the model in a story run (v19b design section 2). Pure, no I/O.
 *
 * Score = outlet count + the largest |day move| of a snapshot ticker the story's headlines name
 * (`headlineMentions`). The shown set is the top 5 important + 2 interesting stories (fewer interesting:
 * important ones fill in), taken from the top `toModel` (10) by score, plus the best-ranked interesting
 * stories, which seldom score high (no market move). My Interests: up to 6 stories that mention a followed
 * interest (a tagged headline), no interesting quota. A shown story whose card is fresh (under 12 h old and
 * fewer than 3 new outlets since it was explained) keeps its card; the rest go to the model, best first.
 */
import { headlineMentions } from "../movers";
import { isMarketWide } from "../symbols";
import type { Quote } from "../types";
import { relatedStories, type Story } from "./cluster";
import type { StoryCard } from "./types";

export interface PickOpts {
  important: number;
  interesting: number;
  toModel: number;
  /** My Interests: only stories with a tagged headline, `important` of them, no interesting quota. */
  interests?: boolean;
  /**
   * At most this many cards per company in a run (owner, Nov 26: 4 of 5 important US cards were Nvidia).
   * Shared sections only: someone who follows one company wants all its news.
   */
  perCompany?: number;
}

export const SHARED_PICK: PickOpts = { important: 5, interesting: 2, toModel: 10, perCompany: 2 };
export const INTERESTS_PICK: PickOpts = { important: 6, interesting: 0, toModel: 10, interests: true };

/** A card is re-explained once it is this old, or once its story gained this many outlets. */
export const CARD_FRESH_MS = 12 * 3600_000;
export const NEW_OUTLETS_REEXPLAIN = 3;

export function storyScore(s: Story, quotes: Quote[]): number {
  let move = 0;
  for (const q of quotes) {
    const m = Math.abs(q.changePct ?? 0);
    if (m > move && Number.isFinite(m) && s.members.some((i) => headlineMentions(i.title, q.symbol))) move = m;
  }
  return s.outlets.length + move;
}

/** The companies a story is about: snapshot tickers of single companies (not indexes, funds or futures) that one of its headlines names. */
export function storyCompanies(s: Story, quotes: Quote[]): string[] {
  return quotes.filter((q) => !isMarketWide(q.symbol) && s.members.some((m) => headlineMentions(m.title, q.symbol))).map((q) => q.symbol);
}

/** `items` in order, dropping an item once every company it names already has `max` kept items (no limit without `max`). */
export function capPerCompany<T>(items: T[], companiesOf: (t: T) => string[], max?: number): T[] {
  if (!max) return items;
  const count = new Map<string, number>();
  return items.filter((t) => {
    const cos = companiesOf(t);
    if (cos.some((c) => (count.get(c) ?? 0) >= max)) return false;
    for (const c of cos) count.set(c, (count.get(c) ?? 0) + 1);
    return true;
  });
}

export function cardFresh(card: StoryCard | undefined, s: Story, now: Date): card is StoryCard {
  if (!card) return false;
  const age = now.getTime() - new Date(card.explainedAt).getTime();
  return age >= 0 && age < CARD_FRESH_MS && s.outlets.length - card.outletsAtExplain < NEW_OUTLETS_REEXPLAIN;
}

/**
 * The run's candidates, best first: the top `toModel` important stories and up to twice the interesting quota
 * (My Interests: the top `toModel` tagged ones). The model scores and picks among them (owner Q16); `selectCards`
 * then keeps the quota.
 */
export function shownStories(stories: Story[], quotes: Quote[], opts: PickOpts): Story[] {
  const pool = opts.interests ? stories.filter((s) => s.members.some((m) => m.tags?.length)) : stories;
  const ranked = pool
    .map((s, i) => ({ s, i, score: storyScore(s, quotes) }))
    .sort((a, b) => b.score - a.score || a.i - b.i) // ties: clustering order (newest first)
    .map((x) => x.s)
    // One card per subject: a story related to a better-ranked one (same event in another cluster, or another
    // event of the same subject) gives its slot to the next subject.
    .reduce<Story[]>((kept, s) => (kept.some((k) => relatedStories(k, s)) ? kept : [...kept, s]), []);
  const capped = capPerCompany(ranked, (s) => storyCompanies(s, quotes), opts.perCompany);
  if (opts.interests) return capped.slice(0, opts.toModel);
  const important = capped.filter((s) => s.kind === "important").slice(0, opts.toModel);
  const interesting = capped.filter((s) => s.kind === "interesting").slice(0, opts.interesting * 2);
  const chosen = new Set([...important, ...interesting]);
  return capped.filter((s) => chosen.has(s));
}

/**
 * The cards to show, from the candidates' cards (in candidate order): the `important` quota of important cards
 * and the `interesting` quota of interesting ones, each by the model's importance (cards without one count 3),
 * ties by candidate rank; too few interesting cards: important ones fill in. `pinned` (a big story) always shows.
 * My Interests: `important` cards whatever their kind. Shown most important first. With `perCompany`, a card
 * whose company (`companies`, by card id) already has that many better cards gives its place to the next one.
 */
export function selectCards(cards: StoryCard[], opts: PickOpts, pinned: Set<string> = new Set(), companies: Map<string, string[]> = new Map()): StoryCard[] {
  const rank = new Map(cards.map((c, i) => [c.id, i]));
  const sorted = [...cards].sort((a, b) => Number(pinned.has(b.id)) - Number(pinned.has(a.id)) || (b.importance ?? 3) - (a.importance ?? 3) || rank.get(a.id)! - rank.get(b.id)!);
  // One count across important and interesting cards: the cap is per run.
  const allowed = new Set(capPerCompany(sorted, (c) => companies.get(c.id) ?? [], opts.perCompany));
  const best = (xs: StoryCard[]) => sorted.filter((c) => xs.includes(c) && allowed.has(c));
  if (opts.interests) return best(cards).slice(0, opts.important);
  const important = best(cards.filter((c) => c.kind !== "interesting"));
  const interesting = best(cards.filter((c) => c.kind === "interesting")).slice(0, opts.interesting);
  const fill = opts.important + opts.interesting - interesting.length;
  return [...important.slice(0, Math.max(opts.important, fill)), ...interesting];
}

/** The run's candidates (`shownStories`), split into those to explain and those whose fresh card is kept. */
export function pickForRun(stories: Story[], cards: Record<string, StoryCard>, quotes: Quote[], now: Date, opts: PickOpts = SHARED_PICK): { candidates: Story[]; explain: Story[]; keep: StoryCard[] } {
  const candidates = shownStories(stories, quotes, opts);
  const explain: Story[] = [];
  const keep: StoryCard[] = [];
  for (const s of candidates) {
    const card = cards[s.id];
    if (cardFresh(card, s, now)) keep.push({ ...card, outlets: s.outlets });
    else explain.push(s);
  }
  return { candidates, explain, keep };
}

/** A story is "big" when 4+ distinct outlets ran it within 30 min of its first headline (owner Q18). */
export const BIG_OUTLETS = 4;
export const BIG_WINDOW_MS = 30 * 60_000;

/**
 * The new story that deserves a card before the next slot: important, first seen in the last 30 min,
 * 4+ distinct outlets all within 30 min of that first headline, and no card yet. The one with most outlets.
 */
/** The stories that would be big if they had no card: important, new within the window, 4+ outlets inside it. */
export function bigCandidates(stories: Story[], now: Date): Story[] {
  return stories.filter((s) => {
    if (s.kind !== "important") return false;
    const first = new Date(s.firstSeen).getTime();
    const age = now.getTime() - first;
    if (!(age >= 0 && age <= BIG_WINDOW_MS)) return false;
    return new Set(s.members.filter((m) => new Date(m.publishedAt).getTime() <= first + BIG_WINDOW_MS).map((m) => m.source)).size >= BIG_OUTLETS;
  });
}

export function bigStoryDue(stories: Story[], cards: Record<string, StoryCard>, now: Date): Story | null {
  let best: Story | null = null;
  for (const s of bigCandidates(stories, now)) if (!cards[s.id] && (!best || s.outlets.length > best.outlets.length)) best = s;
  return best;
}
