/**
 * "Make your own call" (V_33): the reader picks up, flat or down before seeing the AI's daily call, and later sees
 * both next to the result. Kept in localStorage only (`ih-own`), never sent. There is no score and no streak
 * (owner's decision): each pick stands next to its own result. Pure; the hook is components/own-calls.ts.
 */
import type { Direction, Outlook } from "./types";

export interface OwnCalls {
  on: boolean;
  /** Call id (`Call.id`, the same as the track record's) → what the reader picked and when. */
  picks: Record<string, { d: Direction; at: string }>;
}
export const NO_OWN: OwnCalls = { on: false, picks: {} };
/** The track record lists recent calls only, so an older pick has nothing to stand next to. */
export const OWN_KEEP_MS = 60 * 86400_000;

/** The graded call a prediction becomes (track.ts recordCalls), or null for weekly calls and those from before v18. */
export const ownCallId = (o: Pick<Outlook, "ticker" | "horizon" | "gradeDate" | "phase">): string | null =>
  o.horizon === "today" && o.gradeDate ? `${o.gradeDate}:${o.ticker}:${o.phase === "mid" ? "m" : "d"}` : null;

/** Whether to ask before showing: the reader wants to be asked, has not picked, and the result is still open. */
export function askFirst(o: Outlook, own: OwnCalls, now: number): boolean {
  const id = ownCallId(o);
  return own.on && !!id && !own.picks[id] && !!o.gradesAt && Date.parse(o.gradesAt) > now;
}

/** One more pick; the first one counts (after it the AI's call is on screen), and old ones go. */
export function addPick(own: OwnCalls, id: string, d: Direction, now: number): OwnCalls {
  const kept = Object.fromEntries(Object.entries(own.picks).filter(([, p]) => now - Date.parse(p.at) < OWN_KEEP_MS));
  return { ...own, picks: kept[id] ? kept : { ...kept, [id]: { d, at: new Date(now).toISOString() } } };
}
