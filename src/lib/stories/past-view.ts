/**
 * The "similar past event" block's data. Its own module because it pulls in the whole past-event library
 * (~52 kB): the page loads it with the block (components/story-past.tsx), not with the first screen.
 */
import { safeHttpUrl } from "../safe-url";
import { resolve as resolvePast, type PastEvent } from "./past";
import type { StoryCard } from "./types";

export type PastView =
  | { kind: "none" }
  | { kind: "event"; date: string; event: string; move: string; source: string; lesson: string; different: string };

/**
 * Date, event, measured move and source come from the library (`resolve`), never the model; the model
 * only adds what is different. An unknown id reads as no precedent. `lookup` is for tests.
 */
export function pastView(past: StoryCard["past"], lookup: (id: string) => PastEvent | undefined = resolvePast): PastView {
  const e = past ? lookup(past.id) : undefined;
  if (!past || !e) return { kind: "none" };
  return { kind: "event", date: e.date, event: e.event, move: e.move, source: safeHttpUrl(e.source), lesson: e.lesson, different: past.different };
}
