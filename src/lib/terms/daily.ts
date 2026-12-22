/**
 * V_34: one word a day for the 07:00 emails. Every weekday has its own three words (60 words, a four-week round), and
 * the one that the morning's briefing uses wins, so nobody gets the same word twice in a month and nothing is stored.
 */
import { finderIn } from "./all";
import { TERM_IDS, type TermId } from "./ids";
import { markTerms } from "./match";

const PER_DAY = 3;
/** Steps through the list so one day's words come from different themes (no common factor with 60). */
const STRIDE = 7;

/** Weekdays since Monday, 5 Jan 1970. A weekend counts as its Friday. */
export function weekdayIndex(date: string): number {
  const days = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) - 4;
  const week = Math.floor(days / 7);
  return week * 5 + Math.min(4, days - week * 7);
}

export function wordsFor(date: string): TermId[] {
  const at = weekdayIndex(date) * PER_DAY;
  return Array.from({ length: PER_DAY }, (_, j) => TERM_IDS[((at + j) * STRIDE) % TERM_IDS.length]);
}

/** `texts`: the briefing, written in `textLang`. */
export function wordOfDay(date: string, texts: string[], textLang: string): TermId {
  const pool = wordsFor(date);
  const seen = new Set<TermId>();
  const finder = finderIn(textLang);
  for (const s of texts) markTerms(s, finder, seen, Infinity);
  return pool.find((id) => seen.has(id)) ?? pool[Math.floor(weekdayIndex(date) / (TERM_IDS.length / PER_DAY)) % PER_DAY];
}
