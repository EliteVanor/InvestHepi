/**
 * The "similar past event" block's data. Its own module because it pulls in the whole past-event library
 * (~52 kB): the page loads it with the block (components/story-past.tsx), not with the first screen.
 */
import { safeHttpUrl } from "../safe-url";
import { resolve as resolvePast, type PastEvent } from "./past";
import type { StoryCard } from "./types";

export type PastView =
  | { kind: "none" }
  | { kind: "event"; date: string; event: string; move: string; /** Where a reader can open it; empty when the source is raw data. */ source: string; /** Then its name is said instead (V_55). */ data?: string; lesson: string; different: string };

/** A feed of numbers, not a page: a tap on it opened a screen of code (50 of the 80 events, whose move was computed from daily closes). */
const RAW: [RegExp, string][] = [[/^https:\/\/push2his\.eastmoney\.com\//, "Eastmoney"]];

/**
 * Date, event, measured move and source come from the library (`resolve`), never the model; the model
 * only adds what is different. An unknown id reads as no precedent. `lookup` is for tests.
 */
export function pastView(past: StoryCard["past"], lookup: (id: string) => PastEvent | undefined = resolvePast): PastView {
  const e = past ? lookup(past.id) : undefined;
  if (!past || !e) return { kind: "none" };
  const data = RAW.find(([re]) => re.test(e.source))?.[1];
  return { kind: "event", date: e.date, event: e.event, move: e.move, source: data ? "" : safeHttpUrl(e.source), ...(data ? { data } : {}), lesson: e.lesson, different: past.different };
}
