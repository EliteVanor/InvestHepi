"use client";

/** V_34: the words this device brings back (`ih-terms`, lib/terms/review.ts). Loaded with the sheet and the quick check. */
import { termForSlug, type TermId } from "@/lib/terms/ids";
import { answered, dueTerms, readReview, startOver, TERMS_KEY, type Review } from "@/lib/terms/review";

const read = (): Review => {
  try {
    return readReview(localStorage.getItem(TERMS_KEY));
  } catch {
    return {};
  }
};
const write = (r: Review) => {
  try {
    localStorage.setItem(TERMS_KEY, JSON.stringify(r));
  } catch {}
};

/** The reader opened a word, or missed a question about it (`slug` may be the AI's own label for it). */
export function learnAgain(slug: string) {
  const id = termForSlug(slug);
  if (id) write(startOver(read(), id, new Date()));
}
export const termAnswered = (id: TermId, right: boolean) => write(answered(read(), id, right, new Date()));
/** At most this many words come back in one quick check. */
export const DUE_MAX = 2;
export const termsDue = () => dueTerms(read(), new Date()).slice(0, DUE_MAX);
