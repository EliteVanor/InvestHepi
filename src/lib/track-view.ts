/**
 * Browser-safe part of the track record: the three kinds of call, each with its own record (owner, Dec 4 2026).
 * "pre" = daily, made before the open (measured from the previous close), "mid" = daily, made during the
 * session (measured from the price then), "week" = the weekly call (5 sessions). Calls from before v18 count as "pre".
 */
export type Category = "pre" | "mid" | "week";
export const CATEGORIES: readonly Category[] = ["pre", "mid", "week"];
