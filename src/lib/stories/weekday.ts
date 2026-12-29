/**
 * V_60: a weekday in "what happened" has to come from somewhere. On Tuesday Dec 29 2026 a card told of "Wednesday" about a headline of
 * Monday that named no day. Known days: those a report of the story names in any of our languages, today, each report's own day and the
 * day before it. Pure.
 */
import { dateFmt } from "../intl";
import { LANGUAGES } from "../languages";

const DAYS = [0, 1, 2, 3, 4, 5, 6];
/** Sunday = 0. */
const NAMES: RegExp[] = DAYS.map((d) => {
  const at = new Date(Date.UTC(2026, 0, 4 + d, 12)); // Jan 4 2026 was a Sunday
  const long = LANGUAGES.map((l) => dateFmt(l.locale, { weekday: "long", timeZone: "UTC" }).format(at));
  const zh = "日一二三四五六"[d];
  return new RegExp([...long, `\\b${["sun(?:day)?", "mon(?:day)?", "tue(?:s|sday)?", "wed(?:nesday)?", "thu(?:rs|rsday)?", "fri(?:day)?", "sat(?:urday)?"][d]}\\b`, `(?:周|週|礼拜)${zh}`, ...(d ? [`thứ ${d + 1}(?!\\d)`] : [])].join("|"), "iu");
});

const EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const VI = ["Nhật", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy"];
/** The weekdays a card's text names. Cards are written in English and Vietnamese only; "lần thứ hai" is "the second time", so a Vietnamese day needs its capital or a word like "hôm" before it. */
export function weekdaysIn(text: string): { day: number; word: string }[] {
  const en = [...text.matchAll(/\b(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/g)].map((m) => ({ day: EN.indexOf(m[0]), word: m[0] }));
  const vi = [...text.matchAll(/(?:[Cc]hủ|[Tt]hứ) (Nhật|Hai|Ba|Tư|Năm|Sáu|Bảy)(?!\p{L})|(?<=(?:hôm|sáng|chiều|tối|vào) )thứ (hai|ba|tư|năm|sáu|bảy)(?!\p{L})/gu)].map((m) => {
    const w = m[1] ?? m[2];
    return { day: VI.findIndex((x) => x.toLowerCase() === w.toLowerCase()), word: m[0] };
  });
  return [...en, ...vi];
}

/** The weekdays in `text` that no report names and that are not about now. */
export function strayWeekdays(text: string, reports: { text: string; at?: string }[], now: Date): string[] {
  const found = weekdaysIn(text);
  if (!found.length) return [];
  const known = new Set(DAYS.filter((d) => reports.some((r) => NAMES[d].test(r.text))));
  known.add(now.getUTCDay());
  for (const r of reports) {
    const t = Date.parse(r.at ?? "");
    if (Number.isFinite(t)) for (const back of [0, 1]) known.add(new Date(t - back * 86_400_000).getUTCDay());
  }
  return found.filter((f) => !known.has(f.day)).map((f) => f.word);
}
