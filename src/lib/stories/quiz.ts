/**
 * "Quick check" (V_31): up to 3 questions on the stories the reader just saw, built in the browser from the
 * cards themselves, and words due for another look (V_34, lib/terms/review.ts). No AI, no score kept. Recalling something helps people remember it
 * better than reading it again, and general knowledge is one of the product's goals. Pure.
 */
import type { Direction } from "../types";
import { termMeta, type TermFile, type TermId } from "../terms/ids";
import type { StoryCard } from "./types";
import { conceptSlug } from "./view";

export type QuizQuestion =
  /** Which way does this story push this market? */
  | { kind: "market"; cardId: string; title: string; symbol: string; changePct?: number; text: string; answer: Direction }
  /** Which story is this "why it matters" about? */
  | { kind: "why"; cardId: string; why: string; options: string[]; answer: number }
  /** Which term does this explanation describe? (The text comes from /api/concepts when the reader starts.) */
  | { kind: "concept"; cardId: string; slug: string; options: string[]; answer: number }
  /** A built-in word this reader opened or missed before: which one is this? */
  | { kind: "term"; id: TermId; names: string[]; plain: string; example: string; options: string[]; answer: number };
type StoryQuestion = Exclude<QuizQuestion, { kind: "term" }>;

export const QUIZ_MAX = 3;
/** Under three stories there is nothing to choose between. */
export const QUIZ_MIN_STORIES = 3;

/** A repeatable sequence of numbers in [0, 1) from a text, so a briefing always asks the same questions. */
function sequence(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three options with the right one at a random place. */
function options(right: string, others: string[], rnd: () => number): { options: string[]; answer: number } {
  const pool = [...others];
  const picked: string[] = [];
  while (picked.length < 2 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const answer = Math.floor(rnd() * (picked.length + 1));
  picked.splice(answer, 0, right);
  return { options: picked, answer };
}

/** Long enough to say something: "Not clear from the reports." is no question (Chinese, Japanese and Korean say more per character). */
const saysSomething = (s: string) => s.trim().length >= (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(s) ? 18 : 45);

/**
 * The questions for a briefing: one on a market, one on why a story matters, one on a term, each about a
 * different story where possible; a kind that isn't available gives its place to another. Empty when the
 * briefing has too little to ask at least two questions without the term (its text may fail to load).
 */
export function buildQuiz(cards: StoryCard[], seed: string): StoryQuestion[] {
  if (cards.length < QUIZ_MIN_STORIES) return [];
  const rnd = sequence(seed);
  const used = new Set<string>();
  const take = (q: StoryQuestion | undefined): StoryQuestion[] => (q && !used.has(q.cardId) ? (used.add(q.cardId), [q]) : []);

  const markets = cards.flatMap((c): StoryQuestion[] => {
    const m = c.markets.find((x) => x.text.trim());
    return m ? [{ kind: "market", cardId: c.id, title: c.title, symbol: m.symbol, changePct: m.changePct, text: m.text, answer: m.direction }] : [];
  });
  const titles = new Set(cards.map((c) => c.title));
  const whys = titles.size < 3 ? [] : cards.filter((c) => saysSomething(c.why)).map((c): StoryQuestion => ({ kind: "why", cardId: c.id, why: c.why, ...options(c.title, [...titles].filter((t) => t !== c.title), rnd) }));
  const terms = new Map(cards.flatMap((c) => c.concepts.map((t) => [conceptSlug(t), { term: t, cardId: c.id }] as const)).filter(([slug]) => slug));
  const concepts = terms.size < 3 ? [] : [...terms].map(([slug, { term, cardId }]): StoryQuestion => ({ kind: "concept", cardId, slug, ...options(term, [...terms].filter(([s]) => s !== slug).map(([, o]) => o.term), rnd) }));

  const first = take(markets[0]);
  const second = take(whys.find((q) => !used.has(q.cardId)));
  const base = [...first, ...second];
  for (const q of [...whys, ...markets]) if (base.length < QUIZ_MAX) base.push(...take(q));
  if (base.length < 2) return [];
  // The term question may be about a story already asked about: it asks for the idea, not the news.
  const term = concepts.find((q) => !base.slice(0, QUIZ_MAX - 1).some((b) => b.cardId === q.cardId)) ?? concepts[0];
  return term ? [...base.slice(0, QUIZ_MAX - 1), term] : base;
}

/** One question a word: its explanation, and three names to choose from (words of its own theme are the likely mix-ups). */
export function termQuestions(ids: TermId[], file: TermFile, seed: string): QuizQuestion[] {
  return ids.map((id) => {
    const { name, plain, example, forms, loose = [] } = file.terms[id];
    const all = Object.keys(file.terms) as TermId[];
    const near = all.filter((x) => x !== id && termMeta(x).theme === termMeta(id).theme);
    return { kind: "term", id, names: [name, ...forms, ...loose], plain, example, ...options(name, near.map((x) => file.terms[x].name), sequence(`${seed}:${id}`)) };
  });
}

/** A term's explanation with the term itself blanked out, in any letter case. */
export function hideTerm(text: string, names: string[]): string {
  return [...new Set(names.map((n) => n.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .reduce((s, n) => s.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu"), "____"), text);
}
