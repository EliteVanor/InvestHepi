/** V_34: every language's glossary, for the server and the tests. The browser loads one file (`load.ts`). */
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { ja } from "./ja";
import { ko } from "./ko";
import { vi } from "./vi";
import { zh } from "./zh";
import type { LangCode } from "../languages";
import type { TermFile } from "./ids";
import { makeFinder, type Finder } from "./match";

export const TERMS: Record<LangCode, TermFile> = { en, vi, zh, ja, ko, es, fr, de };
export const termsIn = (lang: string): TermFile => TERMS[lang as LangCode] ?? en;

const finders = new Map<string, Finder>();
/** The finder for a language, built once. */
export function finderIn(lang: string, loose = false): Finder {
  const file = termsIn(lang);
  const key = `${file === en ? "en" : lang}:${loose}`;
  if (!finders.has(key)) finders.set(key, makeFinder(file, loose));
  return finders.get(key)!;
}
