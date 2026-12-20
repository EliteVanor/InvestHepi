/**
 * Reader reports (V_26, trust): "Report a problem" on a story card sends what was wrong (a fact, the
 * translation, something else) and an optional note. Reports are kept per UTC day at `reports:<date>`
 * for 30 days, newest last, at most REPORTS_DAILY_MAX a day app-wide and REPORT_IP_DAILY_LIMIT per
 * address, and shown to the admin in Status. No AI, no email: the owner reads them and fixes the cause.
 * Cost: one INCR+EXPIRE pipeline, one GET and one SET per report; the admin's Status adds one MGET.
 */
import { dayIn } from "./dates";
import { REPORT_KINDS, type ReportKind } from "./reports-view";
import { getJSON, getMany, setJSON } from "./store";

export { REPORT_KINDS, type ReportKind };

export interface Report {
  at: string;
  section: string;
  storyId: string;
  /** The card's title as the reader saw it (their language), so the owner knows which card without a lookup. */
  title: string;
  kind: ReportKind;
  note?: string;
  lang: string;
}

export const REPORTS_DAILY_MAX = 200;
export const REPORT_IP_DAILY_LIMIT = 5;
const KEEP_DAYS = 30;
const SECTIONS = new Set(["world", "us", "vn", "interests"]);

const key = (date: string) => `reports:${date}`;
const clean = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Check a report from the page; null when it isn't one. */
export function parseReport(body: unknown, now: Date): Report | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const section = clean(b.section, 16);
  const storyId = clean(b.storyId, 64);
  const kind = REPORT_KINDS.find((k) => k === b.kind);
  if (!SECTIONS.has(section) || !storyId || !kind) return null;
  const note = clean(b.note, 300);
  return { at: now.toISOString(), section, storyId, title: clean(b.title, 160), kind, ...(note ? { note } : {}), lang: clean(b.lang, 8) || "en" };
}

/** Add a report to today's list; false when today's list is full. */
export async function saveReport(r: Report, now: Date): Promise<boolean> {
  const date = dayIn("UTC", now);
  const list = (await getJSON<Report[]>(key(date))) ?? [];
  if (list.length >= REPORTS_DAILY_MAX) return false;
  list.push(r);
  await setJSON(key(date), list, KEEP_DAYS * 86_400);
  return true;
}

/** The last `days` days of reports, newest first, in one MGET (the admin's Status panel). */
export async function recentReports(days = 7, now = new Date()): Promise<Report[]> {
  const dates = Array.from({ length: days }, (_, i) => dayIn("UTC", new Date(now.getTime() - i * 86_400_000)));
  const lists = await getMany<Report[]>(dates.map(key));
  // Each day's list is oldest first and the days come newest first: reverse each day, so reports made in
  // the same millisecond still come newest first.
  return lists.flatMap((l) => (Array.isArray(l) ? [...l].reverse() : []));
}
