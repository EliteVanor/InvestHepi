import { askedLang } from "@/lib/page-ask";
import { LEARN } from "@/lib/terms/words";

/** No such word: a mistyped link. Answered with a real 404. */
export default async function WordGone() {
  const lang = await askedLang();
  const w = LEARN[lang];
  return (
    <main className="legal story-page learn" lang={lang}>
      <a href="/" className="legal-back">
        ← InvestHepi
      </a>
      <h1>{w.gone}</h1>
      <p>{w.goneBody}</p>
      <p>
        <a href={`/learn?lang=${lang}`}>{w.back} ›</a>
      </p>
    </main>
  );
}
