/** V_34: a text on a server page with its glossary words as links to their pages (the app's own cards open a sheet: terms.tsx). */
import { finderIn } from "@/lib/terms/all";
import type { TermId } from "@/lib/terms/ids";
import { markTerms } from "@/lib/terms/match";

/** `textLang`: the language of `text`; `lang`: the reader's. `seen` is shared by the texts of a page: each word is linked once. */
export function LinkedText({ text, textLang, lang, seen, loose = false, max }: { text: string; textLang: string; lang: string; seen: Set<TermId>; loose?: boolean; max?: number }) {
  return (
    <>
      {markTerms(text, finderIn(textLang, loose), seen, max).map((p, i) =>
        p.id ? (
          <a key={i} className="term" href={`/learn/${p.id}?lang=${lang}`}>
            {p.text}
          </a>
        ) : (
          p.text
        ),
      )}
    </>
  );
}
