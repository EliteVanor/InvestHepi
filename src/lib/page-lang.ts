/**
 * V_45: which language a public page opens in, and the links people send to each other. A sent link carries `hl` (the language
 * of the text it was sent with), never `lang`: the one who opens it reads their own language, and `hl` only counts where
 * nobody says what they read, such as the preview a chat app makes. `lang` in an address is a choice: it always wins.
 */
import { isLang, type LangCode } from "./languages";
import { nameFmt } from "./intl";

export type LangQuery = { lang?: string | string[]; hl?: string | string[] };

/** The first language of the browser that we speak. */
export function browserLang(acceptLanguage: string | null): LangCode | null {
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code)) return code as LangCode;
  }
  return null;
}
export function pageLang(q: LangQuery, acceptLanguage: string | null): LangCode {
  if (isLang(q.lang)) return q.lang as LangCode;
  return browserLang(acceptLanguage) ?? (isLang(q.hl) ? (q.hl as LangCode) : "en");
}

/** The address to send for a page read in `lang`. A page address of ours in, the same address without the sender's own language out. */
export function linkToSend(address: string, lang: string): string {
  const u = new URL(address, "http://x");
  u.searchParams.delete("lang");
  if (isLang(lang)) u.searchParams.set("hl", lang);
  const path = `${u.pathname}${u.search}${u.hash}`;
  return u.origin === "http://x" ? path : `${u.origin}${path}`;
}
/** A language's name in another: "Vietnamese" for an English reader. */
export const langName = (lang: string, inLang: string): string => nameFmt([inLang], { type: "language" }).of(lang) ?? lang;
