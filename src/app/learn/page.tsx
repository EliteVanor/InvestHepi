/**
 * V_34: the glossary: every explained word, by theme, with a search. Built-in words need no store; the AI's concept
 * cards join when it answers (lib/terms/page.ts).
 */
import { PageLangs, ReadIn } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { LearnList, type LearnGroup } from "@/components/learn";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { pageMeta } from "@/lib/page-meta";
import { pageLang } from "@/lib/page-lang";
import { TERMS, termsIn } from "@/lib/terms/all";
import { TERM_IDS, termMeta, THEMES } from "@/lib/terms/ids";
import { foldSearch } from "@/lib/terms/match";
import { aiConcepts } from "@/lib/terms/page";
import { LEARN } from "@/lib/terms/words";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[]; hl?: string | string[] }> };

async function langOf({ searchParams }: Props): Promise<LangCode> {
  return pageLang(await searchParams, (await headers()).get("accept-language"));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  return pageMeta({ lang, at: (l) => `/learn?lang=${l}`, title: LEARN[lang].title, description: LEARN[lang].intro });
}

export default async function LearnPage(props: Props) {
  const lang = await langOf(props);
  const t = makeT(lang);
  const w = LEARN[lang];
  const { terms } = termsIn(lang);
  const find = (...names: string[]) => names.map(foldSearch).join("|");
  const groups: LearnGroup[] = THEMES.map((th) => ({
    id: th,
    title: w.themes[th],
    words: TERM_IDS.filter((id) => termMeta(id).theme === th).map((id) => {
      const x = terms[id];
      const en = TERMS.en.terms[id];
      return { slug: id, name: x.name, plain: x.plain, find: find(x.name, ...x.forms, ...(x.loose ?? []), en.name, ...en.forms, ...(en.loose ?? []), id) };
    }),
  }));
  const { list } = await aiConcepts(lang);
  if (list.length) groups.push({ id: "news", title: w.ai, note: w.aiNote, words: list.map((c) => ({ slug: c.slug, name: c.term, plain: c.plain, ...(c.lang === lang ? {} : { lang: c.lang }), find: find(c.term, c.slug) })) });
  return (
    <main className="legal story-page learn" lang={lang}>
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back">
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <p>
        <a href={`/start?lang=${lang}`}>{t("new.here")} ›</a>
      </p>
      <LearnList groups={groups} lang={lang} words={{ search: w.search, none: w.none, found: w.found }} />
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <p>{w.madeUp}</p>
        <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
