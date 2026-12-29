"use client";

/** "Next update about 12:30", at the end of the stories. In its own file: it needs the whole timetable, which nobody waits for (V_58). */
import { nextBriefingRun } from "@/lib/timetable";
import type { SectionId } from "@/lib/types";
import { usePrefs } from "./prefs";

export function NextUpdate({ section }: { section: SectionId }) {
  const { t, timeAt } = usePrefs();
  const next = nextBriefingRun(section, Date.now());
  return next && ` ${t("story.doneNext", { time: timeAt(next) })}`;
}
