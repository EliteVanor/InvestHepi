/**
 * Prediction shapes and pure helpers, safe for the browser (predictions.ts holds the server side).
 */
import { localNow, nthWeekday, type Phase, type SlotMarket } from "./markets";
import type { Outlook, SectionId } from "./types";

export interface PredRun {
  phase: Phase;
  /** When the run happened (ISO). */
  at: string;
  provider: string;
  /** Local session date the daily calls are graded on (the weekly calls' first day). */
  date: string;
  /** Weekly run: the 5th weekday, whose close grades it. */
  endDate?: string;
  items: Outlook[];
}

export interface PredictionSet {
  scope: string;
  section: SectionId;
  market: SlotMarket;
  /** The market's clock (labels: "Before market · 08:15 Hanoi"). */
  tz: string;
  daily?: PredRun;
  weekly?: PredRun;
  /** The latest run couldn't work from the latest data (no AI call): when, and what was missing. */
  unavailable?: { phase: Phase; at: string; gaps: { symbol: string; kind: "close" | "live" | "price"; date?: string }[] };
  /** Set on translated copies. */
  language?: string;
  translatedFrom?: string;
}

/** The run's last day is over on its market's clock (`today` there): a daily call's own day, a weekly call's fifth. */
export const ended = (run: PredRun, today: string) => (run.endDate ?? run.date) < today;

/**
 * Every current call of a section (daily first), for Ask AI, emails, the stock sheet and catch-up, which write "Today" and "This week" beside
 * them. When no new run came (V_65: the store was away for two weeks), a weekly call leaves after its last day, and a daily one after the
 * next session, whose own calls should have replaced it. The predictions card still shows them, with their dates.
 */
export function callsOf(sets: PredictionSet[], now: Date | number = Date.now()): Outlook[] {
  const of = (s: PredictionSet, run?: PredRun) => (run && !ended(run.endDate ? run : { ...run, endDate: nthWeekday(run.date, 2, s.tz) }, localNow(now, s.tz).date) ? run.items : []);
  return [...sets.flatMap((s) => of(s, s.daily)), ...sets.flatMap((s) => of(s, s.weekly))];
}
