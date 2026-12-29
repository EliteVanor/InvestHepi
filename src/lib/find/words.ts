/** V_44: the words of the search in one object, for the sheet (which has the app's words) and for /search (which gets them from the server). */
import type { MsgKey, T } from "../i18n/core";
import type { Kind, Looked } from "./types";
import { listFmt, numFmt } from "../intl";

const KEYS = ["all", "company", "word", "page", "day", "calendar", "story", "headline", "near", "none", "closest", "looked", "nWord", "nCompany", "nPage", "nCalendar", "nStory", "nHeadline", "unstored", "failed", "dayPast", "dayNext", "market", "when", "any", "d1", "d7", "d14", "filters", "private", "outside"] as const;
export type FindWords = Record<(typeof KEYS)[number], string>;
export const findWords = (t: T): FindWords => Object.fromEntries(KEYS.map((k) => [k, t(`find.${k}` as MsgKey)])) as FindWords;

const COUNT: Record<keyof Looked, keyof FindWords> = { word: "nWord", company: "nCompany", page: "nPage", calendar: "nCalendar", story: "nStory", headline: "nHeadline" };
/** "60 explained words, 2,356 companies and markets and 214 headlines": only what there was to search. */
export function lookedLine(l: Looked, w: FindWords, locale: string): string {
  const n = numFmt(locale);
  const parts = (Object.keys(COUNT) as (keyof Looked)[]).filter((k) => l[k]).map((k) => w[COUNT[k]].replace("{n}", n.format(l[k])));
  return w.looked.replace("{l}", listFmt(locale, { type: "conjunction" }).format(parts));
}
export const kindName = (k: Kind, w: FindWords) => w[k];
