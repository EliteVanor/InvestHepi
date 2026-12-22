/**
 * V_34: which glossary words come back in the quick check, and when. A word the reader opened or got wrong returns
 * after 1, 3 and 7 days; three right answers and it is forgotten. Kept in localStorage only (`ih-terms`), never
 * sent, and no score is kept: a word's next day is all there is. Pure; days are the reader's own calendar days.
 */
import { isTermId, type TermId } from "./ids";

export const TERMS_KEY = "ih-terms";
export const GAPS = [1, 3, 7] as const;
/** Word → which gap it is in, and the day it returns (YYYY-MM-DD). */
export type Review = Partial<Record<TermId, { step: number; due: string }>>;

export const dayOf = (at: Date) => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
/** Calendar days, not 24-hour steps: a clock change must not lose or repeat a day. */
const inDays = (at: Date, n: number) => dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() + n, 12));

/** Opened, or answered wrong: the word starts over. */
export const startOver = (r: Review, id: TermId, now: Date): Review => ({ ...r, [id]: { step: 0, due: inDays(now, GAPS[0]) } });

export function answered(r: Review, id: TermId, right: boolean, now: Date): Review {
  if (!right) return startOver(r, id, now);
  const step = (r[id]?.step ?? 0) + 1;
  const { [id]: _done, ...rest } = r;
  return step < GAPS.length ? { ...rest, [id]: { step, due: inDays(now, GAPS[step]) } } : rest;
}

/** Words due today or earlier, the longest waiting first. */
export const dueTerms = (r: Review, now: Date): TermId[] =>
  (Object.entries(r) as [TermId, { due: string }][])
    .filter(([, v]) => v.due <= dayOf(now))
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0]))
    .map(([id]) => id);

/** What was read back from this device, without anything this version doesn't know. */
export function readReview(raw: string | null): Review {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(
      Object.entries(v).filter(([id, x]) => isTermId(id) && !!x && Number.isInteger(x.step) && x.step >= 0 && x.step < GAPS.length && typeof x.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.due)).map(([id, x]) => [id, { step: x.step, due: x.due }]),
    ) as Review;
  } catch {
    return {};
  }
}
