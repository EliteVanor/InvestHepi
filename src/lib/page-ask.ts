/** V_63: the language a page is asked in, from its address and the browser's own list (page-lang.ts decides). For pages on the server. */
import { headers } from "next/headers";
import type { LangCode } from "./languages";
import { type LangQuery, pageLang } from "./page-lang";

export type LangProps = { searchParams: Promise<LangQuery> };
export const askedLang = async (q: LangQuery | Promise<LangQuery> = {}): Promise<LangCode> => pageLang(await q, (await headers()).get("accept-language"));
