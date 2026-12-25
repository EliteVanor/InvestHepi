/**
 * "New" and "Updated" marks on story cards (V_31): what this device has already read, per section.
 * Kept in localStorage only (`ih-stories`), never sent. Pure; the hook is components/story-marks.ts.
 */
import type { StoryCard } from "./types";

/** Story id → the `explainedAt` of the version the reader saw. */
export type StorySeen = Record<string, string>;
/** "corrected" (V_48): the reader saw a version that was corrected since. */
export type Mark = "new" | "updated" | "corrected";
type Marked = Pick<StoryCard, "id" | "explainedAt" | "earlier" | "fixes">;
/** When the card last said something else: written again, or corrected by hand. */
const versionOf = (c: Marked) => (c.fixes ?? []).reduce((at, f) => (f.at > at ? f.at : at), c.explainedAt);

/** A version older than this is forgotten (cards live 3 days, so nothing on screen is). */
export const SEEN_KEEP_MS = 7 * 86400_000;

/**
 * "new": never seen on this device. "updated": written again since, and it says something else now
 * (`earlier` holds each line that changed with the time of its version, so a rewrite in the same words
 * is not an update). Nothing on a first visit: everything would be new.
 */
export function markOf(card: Marked, seen: StorySeen | undefined): Mark | null {
  if (!seen) return null;
  const at = seen[card.id];
  if (!at) return "new";
  if ((card.fixes ?? []).some((f) => f.at > at)) return "corrected";
  return card.explainedAt > at && (card.earlier ?? []).some((e) => e.at >= at) ? "updated" : null;
}

export function marksFor(cards: Marked[], seen: StorySeen | undefined): Record<string, Mark> {
  return Object.fromEntries(cards.flatMap((c) => { const m = markOf(c, seen); return m ? [[c.id, m] as const] : []; }));
}

/** `seen` with these cards read, and old versions dropped. */
export function remember(seen: StorySeen, cards: Marked[], now: number): StorySeen {
  const all = { ...seen, ...Object.fromEntries(cards.map((c) => [c.id, versionOf(c)])) };
  return Object.fromEntries(Object.entries(all).filter(([, at]) => now - Date.parse(at) < SEEN_KEEP_MS));
}
