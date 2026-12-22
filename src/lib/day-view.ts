/** V_35: the "Today in ..." lines for server-made texts: `/day/<section>` and the 07:00 section emails. */
import type { T } from "./i18n/core";
import type { LangCode } from "./languages";
import { usDay } from "./us-day";
import { usLines, usMissing } from "./us-day-lines";
import { vnDay } from "./vn-day";
import { dayLines, dayMissing, type DayLine } from "./vn-day-lines";

export interface DayView {
  title: string;
  lines: DayLine[];
  missing: string;
}

/** Null for a section without numbers, when none could be read, or when the sources need longer than `maxMs`. */
export async function dayView(section: string, t: T, lang: LangCode, maxMs = 4000): Promise<DayView | null> {
  if (section !== "vn" && section !== "us") return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((r) => (timer = setTimeout(() => r(null), maxMs)));
  const read = section === "vn" ? vnDay().then((d) => ({ lines: dayLines(d, t, lang), missing: dayMissing(d, t, lang) })) : usDay().then((d) => ({ lines: usLines(d, t, lang), missing: usMissing(d, t, lang) }));
  const got = await Promise.race([read.catch(() => null), late]);
  clearTimeout(timer);
  return got?.lines.some((l) => l.id !== "ftse") ? { title: t(section === "vn" ? "vd.title" : "ud.title"), ...got } : null;
}
