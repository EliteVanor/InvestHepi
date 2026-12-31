/**
 * V_35: "Today in the US" in words: what a saver, a borrower and a shopper feel, from the snapshot of us-day.ts. Pure;
 * the same rules as vn-day-lines.ts (sentences chosen by code, a missing number takes its sentence with it).
 */
import { hardlyMoved } from "./hardly-moved";
import type { MsgKey, T } from "./i18n/core";
import { langInfo, type LangCode } from "./languages";
import { DAYS_SHOWN, dayWords, type DayLine } from "./vn-day-lines";
import { oneStop } from "./one-stop";
import { dateFmt, numFmt } from "./intl";

export type UsPart = "save" | "y10" | "inflation" | "jobless" | "euro";
/** A daily rate: percent a year. */
export interface RateDay {
  date: string;
  value: number;
}
/** A monthly number from the Bureau of Labor Statistics; `month` is "2026-11". */
export interface MonthNumber {
  month: string;
  value: number;
  before?: number;
}
export interface UsDay {
  at: string;
  missing: UsPart[];
  /** 3-month Treasury. */
  save?: { days: RateDay[] };
  y10?: { days: RateDay[]; two?: number };
  /** Consumer prices against a year earlier, percent. */
  inflation?: MonthNumber;
  /** Unemployment rate, percent. */
  jobless?: MonthNumber;
  euro?: { days: RateDay[] };
}

/** The value about a month before the newest one: the last at least 28 days older. */
const monthAgo = (days: RateDay[]) => [...days].reverse().find((d) => Date.parse(days.at(-1)!.date) - Date.parse(d.date) >= 28 * 86_400_000);

export function usLines(d: UsDay, t: T, lang: LangCode): DayLine[] {
  const w = dayWords(t, lang);
  const locale = langInfo(lang).locale;
  const say = (key: MsgKey, vars?: Record<string, string | number>) => oneStop(t(key, vars));
  const num = (n: number, digits: number) => numFmt(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const pct = (n: number, digits: number) => numFmt(locale, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n / 100);
  const month = (m: string) => dateFmt(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`));
  const out: DayLine[] = [];

  if (d.save) {
    const last = d.save.days.at(-1)!;
    const ago = monthAgo(d.save.days);
    out.push({
      id: "save", label: t("ud.save"), value: pct(last.value, 2), text: [say("ud.s.now", { p: pct(last.value, 2) })],
      more: [say("ud.s.why"), ...(ago ? [say("ud.ago", { p: pct(ago.value, 2) })] : [])], day: w.day(last.date), source: "US Treasury", term: "interest-rate",
    });
  }
  if (d.y10) {
    const last = d.y10.days.at(-1)!;
    const prev = d.y10.days.at(-2);
    const move = prev ? Math.round((last.value - prev.value) * 100) / 100 : null;
    const ago = monthAgo(d.y10.days);
    const vars = { p: pct(last.value, 2), v: num(Math.abs(move ?? 0), 2) };
    const text = [say(move == null ? "ud.y.now" : move === 0 ? "ud.y.same" : move > 0 ? "ud.y.up" : "ud.y.down", vars)];
    const more = [say("ud.y.why"), ...(ago ? [say("ud.ago", { p: pct(ago.value, 2) })] : [])];
    if (d.y10.two != null && d.y10.two !== last.value) more.push(say(last.value > d.y10.two ? "ud.y.normal" : "ud.y.upside", { p: pct(d.y10.two, 2) }));
    const rows = d.y10.days.slice(-DAYS_SHOWN);
    out.push({
      id: "y10", label: t("ud.y10"), value: pct(last.value, 2), text, more, day: w.day(last.date), source: "US Treasury", term: "bond-yield",
      ...(rows.length >= 5 ? { chart: { kind: "line", title: t("ud.y.chart"), rows: rows.map((x) => ({ date: x.date, day: w.day(x.date), value: x.value, text: pct(x.value, 2) })) } } : {}),
    });
  }
  if (d.inflation) {
    const { value, before } = d.inflation;
    out.push({ id: "inflation", label: t("ud.inflation"), value: pct(value, 1), text: [say(value >= 0 ? "ud.i.up" : "ud.i.down", { p: pct(Math.abs(value), 1), month: month(d.inflation.month) })], more: before == null ? [] : [say("ud.before", { p: pct(before, 1) })], day: month(d.inflation.month), source: "BLS", term: "cpi" });
  }
  if (d.euro) {
    const last = d.euro.days.at(-1)!;
    const prev = d.euro.days.at(-2);
    const move = prev ? (last.value / prev.value - 1) * 100 : 0;
    const ago = monthAgo(d.euro.days);
    // What the dollar did, so the other way round from the price of a euro.
    const month1 = ago ? (ago.value / last.value - 1) * 100 : null;
    const vars = { v: num(last.value, 2), p: w.pct(move, 1) };
    out.push({
      id: "euro", label: t("vd.dollar"), value: t("ud.e.value", { v: num(last.value, 2) }), text: [say(hardlyMoved(move) ? "ud.e.same" : move > 0 ? "ud.e.up" : "ud.e.down", vars)],
      more: month1 == null ? [] : [hardlyMoved(month1) ? say("vd.d.monthSame") : say(month1 > 0 ? "ud.e.monthUp" : "ud.e.monthDown", { p: w.pct(month1, 1) })], day: w.day(last.date), source: "VNDirect", term: "exchange-rate",
    });
  }
  if (d.jobless) {
    const { value, before } = d.jobless;
    out.push({ id: "jobless", label: t("ud.jobless"), value: pct(value, 1), text: [say("ud.j.now", { p: pct(value, 1), month: month(d.jobless.month) })], more: before == null ? [] : [say("ud.before", { p: pct(before, 1) })], day: month(d.jobless.month), source: "BLS", term: "jobs-report" });
  }
  return out;
}

export function usMissing(d: UsDay, t: T, lang: LangCode): string {
  return d.missing.length ? t("vd.missing", { list: dayWords(t, lang).list(d.missing.map((p) => t(p === "euro" ? "vd.dollar" : (`ud.${p}` as MsgKey)))) }) : "";
}
