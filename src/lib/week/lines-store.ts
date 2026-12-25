/** V_49: the three opening lines of each section for a week, written by AI once on Saturday (lines.ts) and kept a year. */
import { LINK_SECTIONS, type LinkSection } from "../stories/link";

export const linesKey = (monday: string) => `week:${monday}`;
export const LINES_KEEP_DAYS = 370;

export interface Tried {
  n: number;
  at: string;
  ok: boolean;
  note?: string;
}
export interface WeekLines {
  monday: string;
  at: string;
  /** Per section: the language they were written in, and the lines in each language there is. */
  sections: Partial<Record<LinkSection, { lang: string; by: Record<string, string[]> }>>;
  /** Per step ("write:vn", "tr:vi"): how it went. A step is tried twice at most. */
  tried: Record<string, Tried>;
}

/** The lines in the reader's language, else as they were written. Pure. */
export const linesIn = (w: WeekLines | null, lang: string): { section: LinkSection; lang: string; lines: string[] }[] =>
  LINK_SECTIONS.flatMap((section) => {
    const s = w?.sections[section];
    const at = s?.by[lang]?.length ? lang : s?.lang;
    return s && at && s.by[at]?.length ? [{ section, lang: at, lines: s.by[at] }] : [];
  });
