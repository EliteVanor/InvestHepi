/**
 * V_34: one word's own page: what it means, an example, and what to read next. A built-in word never needs the
 * store; an AI concept card is read from the kept list (lib/terms/page.ts). Another spelling of a built-in word
 * goes to its page; anything else answers 404 (not-found.tsx).
 */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { LearnRead } from "@/components/learn";
import { LinkedText } from "@/components/linked-text";
import { StoryActions } from "@/components/story-page";
import { appUrl } from "@/lib/app-url";
import { makeT } from "@/lib/i18n";
import { isLang, LANGUAGES, langInfo, type LangCode } from "@/lib/languages";
import { pageLang } from "@/lib/stories/page";
import { SLUG_MAX, SLUG_RE } from "@/lib/stories/view";
import { TERMS, termsIn } from "@/lib/terms/all";
import { isTermId, termForSlug, termMeta, type TermId } from "@/lib/terms/ids";
import { aiConcepts } from "@/lib/terms/page";
import { LEARN } from "@/lib/terms/words";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string | string[] }> };
interface Word {
  name: string;
  /** The English name, for a reader of another language (news and apps often use it). */
  english?: string;
  plain: string;
  example?: string;
  id?: TermId;
  lang: string;
}

async function open({ params, searchParams }: Props): Promise<{ slug: string; lang: LangCode; word: Word | null }> {
  const { slug } = await params;
  const q = (await searchParams).lang;
  const lang = pageLang(typeof q === "string" ? q : undefined, (await headers()).get("accept-language"), isLang) as LangCode;
  if (slug.length > SLUG_MAX || !SLUG_RE.test(slug)) notFound();
  const id = termForSlug(slug);
  if (id && id !== slug) permanentRedirect(`/learn/${id}?lang=${lang}`);
  if (isTermId(slug)) {
    const { name, plain, example } = termsIn(lang).terms[slug];
    const english = TERMS.en.terms[slug].name;
    return { slug, lang, word: { name, plain, example, id: slug, lang, ...(lang !== "en" && english !== name ? { english } : {}) } };
  }
  const { list, down } = await aiConcepts(lang);
  const c = list.find((x) => x.slug === slug);
  if (!c && !down) notFound();
  return { slug, lang, word: c ? { name: c.term, plain: c.plain, example: c.example, lang: c.lang } : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, lang, word } = await open(props);
  if (!word) return { title: `${LEARN[lang].down} · InvestHepi`, robots: { index: false } };
  const at = (l: string) => `/learn/${slug}?lang=${l}`;
  return {
    title: `${word.name} · InvestHepi`,
    description: word.plain,
    // The AI's cards are not checked by a person: readers can open them, search engines don't list them.
    ...(word.id ? {} : { robots: { index: false } }),
    ...(appUrl() ? { alternates: { canonical: at(lang), languages: Object.fromEntries(LANGUAGES.map((l) => [l.code, at(l.code)])) } } : {}),
    openGraph: { type: "article", siteName: "InvestHepi", title: word.name, description: word.plain, url: at(lang), locale: langInfo(lang).locale.replace("-", "_") },
  };
}

export default async function LearnWordPage(props: Props) {
  const { slug, lang, word } = await open(props);
  const t = makeT(lang);
  const w = LEARN[lang];
  const top = (
    <nav className="sp-top" aria-label="InvestHepi">
      <a href={`/learn?lang=${lang}`} className="legal-back">
        ← {w.back}
      </a>
      <a href="/">{t("sp.back")}</a>
    </nav>
  );
  if (!word)
    return (
      <main className="legal story-page learn" lang={lang}>
        {top}
        <h1>{w.down}</h1>
        <p>{w.downBody}</p>
      </main>
    );
  // Other glossary words in this text are links; the word itself is not.
  const seen = new Set<TermId>(word.id ? [word.id] : []);
  const linked = (text: string) => <LinkedText text={text} textLang={word.lang} lang={lang} seen={seen} loose max={99} />;
  const { terms } = termsIn(lang);
  const text = `${word.name}\n\n${word.plain}${word.example ? `\n\n${t("concept.example")}: ${word.example}` : ""}`;
  return (
    <main className="legal story-page learn" lang={lang}>
      {top}
      <article lang={word.lang}>
        <h1>{word.name}</h1>
        {word.english && (
          <p className="legal-updated" lang="en">
            {word.english}
          </p>
        )}
        <p className="sp-lead">{linked(word.plain)}</p>
        {word.example && (
          <div className="concept-example">
            <b lang={lang}>{t("concept.example")}</b>
            <p>{linked(word.example)}</p>
          </div>
        )}
        {!word.id && (
          <p className="legal-updated" lang={lang}>
            {w.aiNote}
          </p>
        )}
      </article>
      {word.id && (
        <section className="sp-screen" aria-labelledby="next">
          <h2 id="next">{t("term.see")}</h2>
          <ul className="learn-list">
            {termMeta(word.id).see.map((id) => (
              <li key={id}>
                <a href={`/learn/${id}?lang=${lang}`}>
                  <b>{terms[id].name}</b>
                  <span>{terms[id].plain}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <StoryActions title={word.name} text={text} full={text} url={`/learn/${slug}?lang=${lang}`} lang={lang} words={{ share: w.share, copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }} />
      <LearnRead slug={slug} />
      <footer className="legal-foot">
        <p>{w.madeUp}</p>
        <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
