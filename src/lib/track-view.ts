/**
 * Browser-safe part of the track record: the three kinds of call, each with its own record (owner, Dec 4 2026).
 * "pre" = daily, made before the open (measured from the previous close), "mid" = daily, made during the
 * session (measured from the price then), "week" = the weekly call (5 sessions). Calls from before v18 count as "pre".
 */
import type { Direction } from "./types";

export type Category = "pre" | "mid" | "week";
/** Fewer graded calls than this and the numbers are labeled early data. */
export const EARLY_CALLS = 30;
export const CATEGORIES: readonly Category[] = ["pre", "mid", "week"];

/**
 * Whether a move of `r`% made a call right. null = no result: a move inside the band says nothing about an
 * up/down call. The one rule for the AI's calls (track.ts) and the reader's own (V_33).
 */
export function judge(direction: Direction, r: number, band: number): boolean | null {
  if (direction === "flat") return Math.abs(r) < band;
  if (Math.abs(r) < band) return null;
  return direction === "up" ? r > 0 : r < 0;
}
