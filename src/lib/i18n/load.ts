/**
 * The browser's dictionaries: English comes with the page (the fallback for a missing key), the reader's
 * language is its own file, fetched once. A failed fetch is tried again after RETRY_MS, then the page
 * goes on in English and the next `loadDict` starts over. English itself comes in two parts: `en-more.ts` (words no
 * first-screen file uses) arrives with the first part of the page that is loaded on demand (`on-demand.tsx`).
 */
import type { LangCode } from "../languages";
import { translator, type Dict, type T } from "./core";
import { en as enFirst } from "./en";

const FILES: Record<Exclude<LangCode, "en">, () => Promise<Dict>> = {
  vi: () => import("./vi").then((m) => m.vi),
  zh: () => import("./zh").then((m) => m.zh),
  ja: () => import("./ja").then((m) => m.ja),
  ko: () => import("./ko").then((m) => m.ko),
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  de: () => import("./de").then((m) => m.de),
};
/** The English words at hand: the first screen's, then all of them. */
const en: Dict = { ...enFirst };
let more: Promise<void> | null = null;

/** The rest of the English words. Whoever draws a part loaded on demand waits for this; a failure is forgotten, so the next try starts over. */
export function restOfEnglish(): Promise<void> {
  more ??= import("./en-more").then((m) => void Object.assign(en, m.enMore));
  more.catch(() => (more = null));
  return more;
}

const RETRY_MS = 1500;
const loading = new Map<LangCode, Promise<Dict>>();

/** The dictionary for `lang`; rejects when its file can't be fetched. `files` is for tests. */
export function loadDict(lang: LangCode, files: Partial<Record<LangCode, () => Promise<Dict>>> = FILES): Promise<Dict> {
  const get = lang === "en" ? undefined : files[lang];
  if (!get) return Promise.resolve(en);
  const had = loading.get(lang);
  if (had) return had;
  const p = get().catch(() => new Promise<void>((r) => setTimeout(r, RETRY_MS)).then(get));
  loading.set(lang, p);
  p.catch(() => loading.delete(lang));
  return p;
}

export const englishT: T = translator(en, en);
export const dictT = (d: Dict): T => translator(d, en);
