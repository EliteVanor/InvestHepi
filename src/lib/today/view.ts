/** V_42: which explanation a row gets, and an index's levels in sentences. Pure and browser-safe. */
import { langInfo, type LangCode } from "../languages";
import { fillIn } from "../one-stop";
import type { TermId } from "../terms/ids";
import type { Levels } from "./levels";
import type { Mark } from "./line";
import type { AboutId, TodayWords } from "./words";

export type { AboutId } from "./words";
/** The glossary's page for each. */
export const TERM_OF: Record<AboutId, TermId> = {
  bank: "central-bank", cpi: "cpi", jobs: "jobs-report", gdp: "gdp", pce: "inflation", ppi: "inflation", jolts: "jobs-report", vn30f: "futures", ftse: "market-upgrade", results: "earnings", dividend: "dividend",
};

export function aboutOf(m: Mark): AboutId | null {
  if (m.release) return m.release === "cpi" || m.release === "jobs" || m.release === "gdp" || m.release === "pce" || m.release === "ppi" || m.release === "jolts" ? m.release : "bank";
  if (m.results) return "results";
  if (m.dividends) return "dividend";
  if (m.kind !== "vn") return null;
  return m.title === "VN30 futures expiry" ? "vn30f" : m.title?.startsWith("FTSE index step") ? "ftse" : null;
}

/** Below this the two are the same in the number shown. */
const SAME = 0.05;
export function levelLines(l: Levels, w: TodayWords, lang: LangCode): string[] {
  const { locale } = langInfo(lang);
  const v = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n);
  const p = (from: number) => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(l.close / from - 1));
  const day = (d: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const off = (from: number) => (l.close / from - 1) * 100;
  const out = [fillIn(w.close, { d: day(l.date), v: v(l.close) })];
  if (l.high) out.push(l.high.date === l.date ? w.top : fillIn(w.below, { p: p(l.high.value), v: v(l.high.value), d: day(l.high.date) }));
  if (l.low) out.push(l.low.date === l.date ? w.bottom : fillIn(w.above, { p: p(l.low.value), v: v(l.low.value), d: day(l.low.date) }));
  for (const [avg, over, under, at] of [[l.avg50, w.over50, w.under50, w.at50], [l.avg200, w.over200, w.under200, w.at200]] as const)
    if (avg) out.push(fillIn(Math.abs(off(avg)) < SAME ? at : off(avg) > 0 ? over : under, { p: p(avg), v: v(avg) }));
  return out;
}
