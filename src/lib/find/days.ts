/**
 * V_44: a day somebody typed: "Monday", "thứ 2", "hôm qua", "21/12", "21 déc.", "12月21日", "2026-12-21". The names come from the browser's
 * and the server's own language data, not from lists of ours. Pure.
 */
import { addDays } from "../markets";
import { langInfo } from "../languages";
import { foldText } from "./text";

/** A day page exists this far back and ahead; nothing is stored or planned further away. */
export const DAYS_BACK = 60;
export const DAYS_ON = 370;
const isDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`)) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;
export const dayInReach = (d: string, today: string) => isDay(d) && d >= addDays(today, -DAYS_BACK) && d <= addDays(today, DAYS_ON);

const at = (d: string) => new Date(`${d}T12:00:00Z`);
const squeeze = (s: string) => foldText(s).replace(/ /g, "");
/** Vietnamese weekdays as people type them; the language data only knows "Thứ Hai". */
const VI: Record<string, number> = { cn: 0, t2: 1, t3: 2, t4: 3, t5: 4, t6: 5, t7: 6, thu2: 1, thu3: 2, thu4: 3, thu5: 4, thu6: 5, thu7: 6 };
/** Short forms of weekdays that are also ordinary short words: "do" (German), "mar" (Spanish), "sat", "sun". */
const LEAST = 3;

interface Names { back: Map<string, number>; week: Map<string, number>; dates: Intl.DateTimeFormat[] }
const kept = new Map<string, Names>();
function namesIn(lang: string): Names {
  const had = kept.get(lang);
  if (had) return had;
  const { locale } = langInfo(lang);
  const out: Names = { back: new Map(), week: new Map(), dates: [] };
  const rel = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const n of [-2, -1, 0, 1, 2]) {
    const word = squeeze(rel.format(n, "day"));
    if (!/\d/.test(word)) out.back.set(word, n);
  }
  for (const style of ["long", "short"] as const) {
    const f = new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" });
    // Dec 20 2026 is a Sunday.
    for (let i = 0; i < 7; i++) {
      const word = squeeze(f.format(at(addDays("2026-12-20", i))));
      if (word.length >= LEAST || /[\u3400-\u9fff\uac00-\ud7af]/.test(word)) out.week.set(word, i);
    }
  }
  if (lang === "vi") for (const [w, i] of Object.entries(VI)) out.week.set(w, i);
  if (lang === "zh") for (const [i, c] of [..."日一二三四五六"].entries()) out.week.set(`星期${c}`, i).set(`周${c}`, i).set(`礼拜${c}`, i);
  if (lang === "ja") for (const [i, c] of [..."日月火水木金土"].entries()) out.week.set(`${c}曜日`, i).set(`${c}曜`, i).delete(c);
  if (lang === "ko") for (const [i, c] of [..."일월화수목금토"].entries()) out.week.set(`${c}요일`, i).delete(c);
  out.dates = (["long", "medium"] as const).flatMap((dateStyle) => [new Intl.DateTimeFormat(locale, { dateStyle, timeZone: "UTC" })]);
  for (const month of ["long", "short"] as const) out.dates.push(new Intl.DateTimeFormat(locale, { month, day: "numeric", timeZone: "UTC" }));
  kept.set(lang, out);
  return out;
}

/** The nearest such day: these numbers in the past two months, else the next time they come. */
function nearest(month: number, day: number, today: string): string | null {
  const y = Number(today.slice(0, 4));
  const all = [y - 1, y, y + 1].map((n) => `${n}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`).filter((d) => dayInReach(d, today));
  return all.filter((d) => d <= today).at(-1) ?? all[0] ?? null;
}

/** Days the text names, the likeliest first; none when it is not a day. A weekday is the last one that has begun. */
export function daysTyped(text: string, lang: string, today: string): string[] {
  const raw = text.normalize("NFKC").trim();
  if (!raw || raw.length > 40) return [];
  const keep = (list: (string | null | undefined)[]) => [...new Set(list)].filter((d): d is string => !!d && dayInReach(d, today));

  let m = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return keep([`${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`]);
  m = raw.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?\.?$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    const year = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : null;
    const make = (month: number, day: number) => (year ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : nearest(month, day, today));
    // Month first in English and where dates are written year, month, day; the other reading when that is no date.
    const monthFirst = lang === "en" || lang === "ja" || lang === "ko" || lang === "zh";
    return keep(monthFirst ? [make(a, b), make(b, a)] : [make(b, a), make(a, b)]);
  }

  const q = squeeze(raw);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  for (const l of lang === "en" ? ["en"] : [lang, "en"]) {
    const n = namesIn(l);
    const back = n.back.get(q);
    if (back !== undefined) return keep([addDays(today, back)]);
    const w = n.week.get(q);
    if (w !== undefined) return keep([addDays(today, -((weekday - w + 7) % 7)), addDays(today, (w - weekday + 7) % 7 || 7)]);
  }
  if (!/\d/.test(q)) return [];
  // A written date: compared with how each day in reach is written.
  for (const l of lang === "en" ? ["en"] : [lang, "en"]) {
    const { dates } = namesIn(l);
    for (let i = 0; i <= DAYS_ON; i++)
      for (const d of i ? [addDays(today, -i), addDays(today, i)] : [today]) {
        if (!dayInReach(d, today)) continue;
        if (dates.some((f) => squeeze(f.format(at(d))) === q)) return [d];
        if (l === "vi" && (q === `ngay${Number(d.slice(8))}thang${Number(d.slice(5, 7))}` || q === `${Number(d.slice(8))}thang${Number(d.slice(5, 7))}`)) return [d];
        // "21 Dec" where the language writes "Dec 21".
        if (l === "en" && dates.slice(2).some((f) => squeeze(f.formatToParts(at(d)).filter((p) => p.type !== "literal").reverse().map((p) => p.value).join("")) === q)) return [d];
      }
  }
  return [];
}
