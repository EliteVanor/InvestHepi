import { headers } from "next/headers";
import { DEAD_END } from "@/lib/dead-end-words";
import { isLang, type LangCode } from "@/lib/languages";
import { pageLang } from "@/lib/stories/page";

/** Any address without a page (the story, word and company pages have their own). Answered with a real 404. */
export default async function NoPage() {
  const lang = pageLang(undefined, (await headers()).get("accept-language"), isLang) as LangCode;
  const w = DEAD_END[lang];
  return (
    <main className="legal story-page" lang={lang}>
      <a href="/" className="legal-back">
        ← InvestHepi
      </a>
      <h1>{w.gone}</h1>
      <p>{w.goneBody}</p>
      <p>
        <a href="/">{w.news} ›</a>
      </p>
    </main>
  );
}
