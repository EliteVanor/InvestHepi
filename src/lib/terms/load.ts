/** V_34: the glossary in the browser: one file per language, fetched when first needed (one retry, a failure is forgotten). */
import { isLang, type LangCode } from "../languages";
import type { TermFile } from "./ids";
import { makeFinder, type Finder } from "./match";

const FILES: Record<LangCode, () => Promise<TermFile>> = {
  en: () => import("./en").then((m) => m.en),
  vi: () => import("./vi").then((m) => m.vi),
  zh: () => import("./zh").then((m) => m.zh),
  ja: () => import("./ja").then((m) => m.ja),
  ko: () => import("./ko").then((m) => m.ko),
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  de: () => import("./de").then((m) => m.de),
};
const RETRY_MS = 1500;
const files = new Map<string, Promise<TermFile>>();
const finders = new Map<string, Promise<Finder>>();

export function loadTerms(lang: string): Promise<TermFile> {
  const l = isLang(lang) ? lang : "en";
  const had = files.get(l);
  if (had) return had;
  const p = FILES[l]().catch(() => new Promise<void>((r) => setTimeout(r, RETRY_MS)).then(FILES[l]));
  files.set(l, p);
  p.catch(() => files.delete(l));
  return p;
}

/** The finder for texts written in `lang`. `loose`: the glossary's own texts. */
export function loadFinder(lang: string, loose = false): Promise<Finder> {
  const key = `${lang}:${loose}`;
  const had = finders.get(key);
  if (had) return had;
  const p = loadTerms(lang).then((f) => makeFinder(f, loose));
  finders.set(key, p);
  p.catch(() => finders.delete(key));
  return p;
}
