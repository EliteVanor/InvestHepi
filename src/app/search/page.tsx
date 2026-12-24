/**
 * V_44: the search on a page of its own (`/search?q=`), with filters for stories and headlines. The page is the same for everyone; what is
 * typed is asked by the browser in a POST, and the addresses written here keep it after the "#" (lib/find/path.ts).
 */
import { ReadIn } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { SearchPage } from "@/components/search-view";
import { findWords } from "@/lib/find/words";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { pageMeta } from "@/lib/page-meta";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function read({ searchParams }: Props) {
  if (!publicReading()) notFound();
  const q = await searchParams;
  return { lang: pageLang(q, (await headers()).get("accept-language")), asked: "q" in q };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, asked } = await read(props);
  const t = makeT(lang);
  return { ...pageMeta({ lang, at: (l) => `/search?lang=${l}`, title: t("search.title"), description: t("search.hint") }), ...(asked ? { robots: { index: false } } : {}) };
}

export default async function SearchServerPage(props: Props) {
  const { lang } = await read(props);
  const t = makeT(lang);
  return (
    <main className="legal story-page search-page" lang={lang}>
      <KeepPage />
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back" data-back>
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{t("search.title")}</h1>
      <p>{t("search.hint")}</p>
      <SearchPage lang={lang} w={findWords(t)} label={t("search.title")} placeholder={t("search.placeholder")} count={t("search.count")} sections={{ world: t("sec.world"), us: t("sec.us"), vn: t("sec.vn") }} />
      <GuideFoot lang={lang} on="search" />
    </main>
  );
}
