/** Calendar titles, times and notes, and the mood gauge's details, in the reader's language (the rest: labels.ts). */
import type { MsgKey, T } from "@/lib/i18n/core";
import { symLabel } from "@/lib/symbols";
import type { CalendarEvent } from "@/lib/types";

const CAL: Record<string, MsgKey> = {
  "FOMC rate decision": "cal.fomc",
  "FOMC rate decision + projections": "cal.fomcSep",
  "CPI inflation": "cal.cpi",
  "Jobs report (nonfarm payrolls)": "cal.jobs",
  "PPI inflation": "cal.ppi",
  "JOLTS job openings": "cal.jolts",
  "US GDP": "cal.gdp",
  "PCE inflation": "cal.pce",
  "ECB rate decision": "cal.ecb",
  "Bank of Japan rate decision": "cal.boj",
  "Bank of England rate decision": "cal.boe",
  "Bank of Korea rate decision": "cal.bok",
  "VN30 futures expiry": "cal.vn30f",
  "Last trading day of HNX shares before the move to HOSE": "cal.hnxLast",
  "HNX shares pause for two days": "cal.hnxPause",
  "Former HNX shares start trading on HOSE and count in the VN-Index": "cal.hnxMove",
};

export function calTitle(t: T, e: CalendarEvent): string {
  if (CAL[e.title]) return t(CAL[e.title]);
  const step = e.title.match(/^FTSE index step for Vietnam \((\d+)% to (\d+)%\)$/);
  if (step) return t("cal.ftse", { a: `${step[1]}%`, b: `${step[2]}%` });
  const m = e.title.match(/^(\S+) earnings(?: \(EPS est\. ([^)]+)\))?$/);
  if (m) return `${t("cal.earningsOf", { sym: symLabel(m[1]) })}${m[2] ? ` (${t("cal.epsEst", { eps: m[2] })})` : ""}`;
  return e.title;
}

export const calWhen = (t: T, s?: string) => (s === "before open" ? t("cal.beforeOpen") : s === "after close" ? t("cal.afterClose") : (s ?? "").replace(/ (Frankfurt|London|Tokyo|Seoul)$/, (_, c: string) => ` ${t(`tz.${c.toLowerCase()}` as MsgKey)}`));

/** Server notes are diagnostics in English; readers get a plain sentence, developers' hints are dropped. */
export function calNotes(t: T, notes: string[]): string[] {
  const out = new Set<string>();
  for (const n of notes) {
    if (n.startsWith("Economic releases incomplete")) out.add(t("cal.noteMacro"));
    else if (n.startsWith("Earnings dates unavailable")) out.add(t("cal.noteEarnings"));
  }
  return [...out];
}

/** Mood gauge part details are built server-side as short English ("-1.3% vs 125d", "4/9 up"). */
export function moodDetail(t: T, detail: string): string {
  let m: RegExpMatchArray | null;
  if ((m = detail.match(/^(\S+) vs 125d$/))) return t("mood.d.vs125", { v: m[1] });
  if ((m = detail.match(/^(\d+)\/(\d+) up$/))) return t("mood.d.up", { n: m[1], m: m[2] });
  if ((m = detail.match(/^(\S+) vs gold$/))) return t("mood.d.vsGold", { v: m[1] });
  if ((m = detail.match(/^(\S+) (\S+) vs 1mo$/))) return t("mood.d.vs1mo", { sym: m[1], v: m[2] });
  return detail; // "RSI 47", "VIX 17.9"
}
