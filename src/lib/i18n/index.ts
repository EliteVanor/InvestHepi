/**
 * UI strings with every language loaded: for the server (alert emails) and tests. Browser code uses
 * `core.ts` and `load.ts`, which fetch only the reader's language. English (en.ts) is the source of
 * truth; other languages fall back to English per key (i18ntest makes sure none are missing). Dates and
 * relative times use Intl, so they localize automatically. One file per language.
 */
import type { LangCode } from "../languages";
import { translator, type Dict, type MsgKey, type T } from "./core";
import { de } from "./de";
import { en as enFirst } from "./en";
import { enMore } from "./en-more";
import { es } from "./es";
import { fr } from "./fr";
import { ja } from "./ja";
import { ko } from "./ko";
import { vi } from "./vi";
import { zh } from "./zh";

export { relTime } from "./core";
export type { MsgKey, T };

const en = { ...enFirst, ...enMore };
const DICTS: Record<LangCode, Dict> = { en, vi, zh, ja, ko, es, fr, de };

export const makeT = (lang: LangCode): T => translator(DICTS[lang] ?? en, en);

/** For tests: every language must translate every key. */
export function missingKeys(): Record<string, string[]> {
  const keys = Object.keys(en) as MsgKey[];
  return Object.fromEntries(Object.entries(DICTS).map(([c, d]) => [c, keys.filter((k) => !(k in d))]));
}
