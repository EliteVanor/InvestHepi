/** V_49: five glossary words that fit a week: what was on the calendar, what its stories used most, then the week's own words of the day. Pure. */
import { addDays } from "../markets";
import { RELEASE_IDS, RELEASES } from "../releases";
import { finderIn } from "../terms/all";
import { wordsFor } from "../terms/daily";
import { termMeta, type TermId } from "../terms/ids";
import { markTerms } from "../terms/match";
import { aboutOf, TERM_OF } from "../today/view";
import type { CalendarEvent } from "../types";

export const WEEK_WORDS_MOST = 5;

/** The word an event on our calendar is about. */
export function termOfEvent(e: Pick<CalendarEvent, "title">): TermId | null {
  const release = RELEASE_IDS.find((id) => e.title.startsWith(RELEASES[id].title));
  const about = aboutOf({ kind: release ? "release" : "vn", release, title: e.title } as Parameters<typeof aboutOf>[0]);
  return about && TERM_OF[about];
}

/** `texts`: the week's stories as they were written, so readers of every language get the same five. */
export function wordsOfWeek(events: Pick<CalendarEvent, "title" | "importance">[], texts: { text: string; lang: string }[], monday: string): TermId[] {
  const used = new Map<TermId, number>();
  for (const { text, lang } of texts) {
    const seen = new Set<TermId>();
    markTerms(text, finderIn(lang), seen, Infinity);
    for (const id of seen) used.set(id, (used.get(id) ?? 0) + 1);
  }
  // "Stock" and "index" stand in every story of every week.
  const often = [...used].filter(([id]) => termMeta(id).theme !== "basics").sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
  const daily = [0, 1, 2, 3, 4].flatMap((i) => wordsFor(addDays(monday, i))[0]);
  return [...new Set([...[...events].sort((a, b) => b.importance - a.importance).flatMap((e) => termOfEvent(e) ?? []), ...often, ...daily])].slice(0, WEEK_WORDS_MOST);
}
