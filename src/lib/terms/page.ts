/**
 * V_34: what the glossary pages (`/learn`, `/learn/<slug>`) show. The 60 built-in words need no store at all. The AI's
 * concept cards join when the store answers: two commands per language, kept an hour in this instance (a card never
 * changes once written), so a crawler walking every page costs next to nothing. Never AI.
 */
import { publicReading } from "../stories/page";
import { listConcepts, type Concept } from "../stories/concepts";
import { storeDown, withMemo } from "../store";
import { termForSlug } from "./ids";

const KEEP_MS = 60 * 60_000;
/** After a refusal: long enough not to ask at every view, short enough to come back soon. */
const RETRY_MS = 5 * 60_000;
const kept = new Map<string, { until: number; value: Promise<{ list: Concept[]; down: boolean }> }>();
/** Tests only. */
export const resetLearnPages = () => kept.clear();

/** AI concept cards without a built-in twin; `down` when the store refused to say. */
export function aiConcepts(lang: string, now = Date.now()): Promise<{ list: Concept[]; down: boolean }> {
  if (!publicReading()) return Promise.resolve({ list: [], down: false });
  const had = kept.get(lang);
  if (had && had.until > now) return had.value;
  const entry: { until: number; value: Promise<{ list: Concept[]; down: boolean }> } = {
    until: now + KEEP_MS,
    value: withMemo(() => listConcepts(lang)).then(
      (all) => {
        const down = !!storeDown();
        if (down) entry.until = now + RETRY_MS;
        return { list: all.filter((c) => !termForSlug(c.slug)), down };
      },
      () => {
        entry.until = now + RETRY_MS;
        return { list: [], down: true };
      },
    ),
  };
  kept.set(lang, entry);
  return entry.value;
}
