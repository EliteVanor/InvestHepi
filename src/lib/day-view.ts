/** V_35: the "Today in ..." lines for server-made texts: `/day/<section>` and the 07:00 section emails. */
import { homeDay } from "./home-day";
import type { HomeId } from "./home-id";
import { homeLines } from "./home-lines";
import { marketName } from "./home-markets";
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

/** What `read` gives, or null when it fails or needs longer than `maxMs`: an email or a page does not wait for slow sources. */
async function inTime<R>(read: Promise<R>, maxMs: number): Promise<R | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((r) => (timer = setTimeout(() => r(null), maxMs)));
  const got = await Promise.race([read.catch(() => null), late]);
  clearTimeout(timer);
  return got;
}

/** Null for a section without numbers, when none could be read, or when the sources need longer than `maxMs`. */
export async function dayView(section: string, t: T, lang: LangCode, maxMs = 4000): Promise<DayView | null> {
  if (section !== "vn" && section !== "us") return null;
  const read = section === "vn" ? vnDay().then((d) => ({ lines: dayLines(d, t, lang), missing: dayMissing(d, t, lang) })) : usDay().then((d) => ({ lines: usLines(d, t, lang), missing: usMissing(d, t, lang) }));
  const got = await inTime(read, maxMs);
  return got?.lines.some((l) => l.id !== "ftse") ? { title: t(section === "vn" ? "vd.title" : "ud.title"), ...got } : null;
}

/** V_38: the reader's own market, for the World email: index and currency. */
export async function homeView(id: HomeId, t: T, lang: LangCode, now: Date, maxMs = 4000): Promise<DayView | null> {
  const d = await inTime(homeDay(id, now), maxMs);
  const lines = d ? homeLines(d, t, lang, now.getTime()) : [];
  return lines.length ? { title: `${t("home.title")}: ${marketName(id, lang)}`, lines: lines.map((l) => ({ id: l.id, label: l.label, value: l.value, text: l.text, more: [], day: l.day, source: l.source, term: l.term })), missing: "" } : null;
}
