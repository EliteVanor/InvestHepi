/**
 * V_43: a chart for somebody who does not see it: the line in sentences, as a table, and as tones. Pure and browser-safe.
 * Every chart of the app goes through here (scripts/v19/chart-words.ts fails on one that does not).
 */
import type { T } from "./i18n";
import { langInfo, type LangCode } from "./languages";
import { oneStop } from "./one-stop";
import { numFmt } from "./intl";

/** One point as the reader sees it: when, and its value as written on the page. */
export interface ChartPoint {
  when: string;
  value: number;
  text: string;
}
export interface ChartSeries {
  /** Needed when two lines share a chart. */
  name?: string;
  points: ChartPoint[];
  /** How far two neighbours are apart, for "the biggest move in one day". */
  step: "day" | "month" | "point";
  /** The values are prices or levels, so a change in percent means something. Not for interest rates, money that flowed, or percentages. */
  percent?: boolean;
  /** Bars around zero: on how many days it was above. */
  bars?: boolean;
  /** The picture uses equal times instead of equal steps, so the tones do too. */
  log?: boolean;
}

/** A price written as on the page (1,658.13), in the reader's own way (1.658,13): a sentence never mixes the two, and a voice reads it right. */
export function ownNumber(lang: LangCode, value: number, shown: string): string {
  const digits = (shown.split(".")[1] ?? "").length;
  return numFmt(langInfo(lang).locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/** Below this the start and the end are "about the same". */
const SAME_PCT = 0.05;

const ends = (p: ChartPoint[]) => {
  let [hi, lo] = [0, 0];
  p.forEach((x, i) => {
    if (x.value > p[hi].value) hi = i;
    if (x.value < p[lo].value) lo = i;
  });
  return { hi, lo };
};

/** The line in sentences, in the order things happened: where it starts, its highest and lowest point, where it ends, its biggest move. */
export function chartWords(t: T, lang: LangCode, s: ChartSeries): string[] {
  const p = s.points;
  if (p.length < 2) return [];
  const { locale } = langInfo(lang);
  const pct = (n: number, sign: boolean) => numFmt(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: sign ? "exceptZero" : "never" }).format(n / 100);
  const [first, last] = [p[0], p.at(-1)!];
  const { hi, lo } = ends(p);
  const at = (x: ChartPoint) => ({ v: x.text, d: x.when });
  const out = [t("cw.start", at(first))];
  for (const i of [hi, lo].sort((a, b) => a - b)) if (i !== 0 && i !== p.length - 1 && hi !== lo) out.push(t(i === hi ? "cw.high" : "cw.low", at(p[i])));
  const by = s.percent && first.value > 0 ? (last.value / first.value - 1) * 100 : null;
  const move = by ?? last.value - first.value;
  const same = by != null ? Math.abs(by) < SAME_PCT : last.text === first.text;
  const key = same ? "cw.endSame" : by != null ? (move > 0 ? "cw.endUpBy" : "cw.endDownBy") : move > 0 ? "cw.endUp" : "cw.endDown";
  out.push(t(key, { ...at(last), p: by == null ? "" : pct(by, false) }));
  if (hi !== lo) {
    if (hi === 0 || hi === p.length - 1) out.push(t(hi ? "cw.endsHigh" : "cw.startsHigh"));
    if (lo === 0 || lo === p.length - 1) out.push(t(lo ? "cw.endsLow" : "cw.startsLow"));
  }
  if (s.percent && p.length > 2) {
    let [most, where] = [0, 0];
    for (let i = 1; i < p.length; i++) {
      const c = p[i - 1].value > 0 ? (p[i].value / p[i - 1].value - 1) * 100 : 0;
      if (Math.abs(c) > Math.abs(most)) [most, where] = [c, i];
    }
    if (Math.abs(most) >= SAME_PCT) out.push(t(s.step === "day" ? "cw.jumpDay" : s.step === "month" ? "cw.jumpMonth" : "cw.jumpPoint", { p: pct(most, true), d: p[where].when }));
  }
  if (s.bars) out.push(t("cw.above", { n: p.filter((x) => x.value > 0).length, all: p.length }));
  return out.map(oneStop);
}

/** What a screen reader says at the picture itself. */
export const chartLabel = (t: T, lang: LangCode, title: string, list: ChartSeries[]): string =>
  `${title}. ${list.map((s) => [s.name && `${s.name}:`, ...chartWords(t, lang, s)].filter(Boolean).join(" ")).join(" ")}`.replace(/([.!?])\. /, "$1 ").trim();

/** The rows of the table: all of them, or evenly spread ones that never miss the first, the last, the highest and the lowest. */
export const MOST_ROWS = 40;
export function tableAt(list: ChartSeries[], most = MOST_ROWS): number[] {
  const n = Math.min(...list.map((s) => s.points.length));
  if (n <= most) return Array.from({ length: n }, (_, i) => i);
  const keep = new Set([0, n - 1]);
  for (const s of list) {
    const { hi, lo } = ends(s.points.slice(0, n));
    keep.add(hi).add(lo);
  }
  const free = most - keep.size;
  for (let k = 1; k <= free; k++) keep.add(Math.round((k * (n - 1)) / (free + 1)));
  return [...keep].sort((a, b) => a - b);
}

/** The line as tones: two octaves, the lowest value at 220 Hz and the highest at 880 Hz. */
export const LOW_HZ = 220;
export const HIGH_HZ = 880;
const MOST_TONES = 250;
export function tones(s: ChartSeries): number[] {
  const f = (v: number) => (s.log && v > 0 ? Math.log(v) : v);
  const v = s.points.map((p) => f(p.value));
  const [lo, hi] = [Math.min(...v), Math.max(...v)];
  const n = Math.min(MOST_TONES, Math.max(2, v.length));
  return Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1)) * (v.length - 1);
    const k = Math.floor(x);
    const val = v[k] + (x - k) * ((v[k + 1] ?? v[k]) - v[k]);
    return LOW_HZ * (HIGH_HZ / LOW_HZ) ** (hi > lo ? (val - lo) / (hi - lo) : 0.5);
  });
}

/** How far neighbours are apart, from their times in seconds. A weekend is a longer gap, so the middle one counts. */
export function stepOf(times: number[]): ChartSeries["step"] {
  const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
  const days = (gaps[Math.floor(gaps.length / 2)] ?? 0) / 86_400;
  return days > 27 && days < 32 ? "month" : days > 0.8 && days < 1.5 ? "day" : "point";
}
