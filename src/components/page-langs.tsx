/** V_45: a public page's languages: at the top when the browser asks for another one than the page is in, and all eight at its foot. Server parts. */
import { headers } from "next/headers";
import { makeT } from "@/lib/i18n";
import { LANGUAGES, type LangCode } from "@/lib/languages";
import { browserLang, langName } from "@/lib/page-lang";
import { tellWords } from "@/lib/tell/words";
import { LangLink } from "./lang-links";

export async function ReadIn({ lang }: { lang: LangCode }) {
  const own = browserLang((await headers()).get("accept-language"));
  if (!own || own === lang) return null;
  return <LangLink className="read-in sp-screen" to={own} text={`${tellWords(own).readIn.replace("{l}", langName(own, own))} ›`} />;
}

/** The top of a public page: the way to the app, and the reader's own language. `back`: a click returns to where they were on our page (stock-actions.tsx). */
export function PageTop({ lang, back = false }: { lang: LangCode; back?: boolean }) {
  return (
    <nav className="sp-top" aria-label="InvestHepi">
      <a href="/" className="legal-back" data-back={back || undefined}>
        ← {makeT(lang)("sp.back")}
      </a>
      <ReadIn lang={lang} />
    </nav>
  );
}

export function PageLangs({ lang }: { lang: LangCode }) {
  return (
    <nav className="page-langs sp-screen" aria-label={tellWords(lang).langs}>
      {LANGUAGES.map((l) => (
        <LangLink key={l.code} to={l.code} text={l.native} current={l.code === lang} />
      ))}
    </nav>
  );
}
