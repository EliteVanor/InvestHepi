/** V_36: every language's guide at once: for the server's pages and the tests, never for the browser. */
import { isLang, type LangCode } from "../languages";
import { guide as de } from "./de";
import { guide as en } from "./en";
import { guide as es } from "./es";
import { guide as fr } from "./fr";
import { guide as ja } from "./ja";
import { guide as ko } from "./ko";
import type { Guide } from "./types";
import { guide as vi } from "./vi";
import { guide as zh } from "./zh";

export const GUIDES: Record<LangCode, Guide> = { en, vi, zh, ja, ko, es, fr, de };
export const guideIn = (lang: string): Guide => (isLang(lang) ? GUIDES[lang] : en);
