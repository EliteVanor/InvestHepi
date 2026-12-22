/**
 * V_36: seven short lessons for someone who has never invested, on one page: it reads without scripts, and once
 * opened it opens again without a network. The words are in lib/guide/<lang>.ts. No product is named.
 */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { FeeCalc } from "@/components/fee-calc";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { LessonPicture } from "@/components/lesson-picture";
import { Lessons } from "@/components/lessons";
import { LinkedText } from "@/components/linked-text";
import { appUrl } from "@/lib/app-url";
import { guideIn } from "@/lib/guide/all";
import { feeExample } from "@/lib/guide/fees";
import { LESSONS } from "@/lib/guide/types";
import { makeT } from "@/lib/i18n";
import { isLang, LANGUAGES, langInfo, type LangCode } from "@/lib/languages";
import { pageLang, publicReading } from "@/lib/stories/page";
import type { TermId } from "@/lib/terms/ids";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

async function langOf({ searchParams }: Props): Promise<LangCode> {
  const q = (await searchParams).lang;
  return pageLang(typeof q === "string" ? q : undefined, (await headers()).get("accept-language"), isLang) as LangCode;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  const { title, intro } = guideIn(lang).start;
  const at = (l: string) => `/start?lang=${l}`;
  return {
    title: `${title} · InvestHepi`,
    description: intro,
    ...(appUrl() ? { alternates: { canonical: at(lang), languages: Object.fromEntries(LANGUAGES.map((l) => [l.code, at(l.code)])) } } : {}),
    openGraph: { type: "website", siteName: "InvestHepi", title, description: intro, url: at(lang), locale: langInfo(lang).locale.replace("-", "_") },
  };
}

export default async function StartPage(props: Props) {
  const lang = await langOf(props);
  const w = guideIn(lang).start;
  const ex = feeExample();
  const num = (x: number) => new Intl.NumberFormat(langInfo(lang).locale).format(x);
  const fill = (s: string) => s.replace("{low}", num(ex.low)).replace("{high}", num(ex.high)).replace("{gap}", num(ex.gap));
  const lessons = LESSONS.map((id) => {
    const l = w.lessons[id];
    // Lessons are read apart, so each marks its own words.
    const seen = new Set<TermId>();
    return {
      id,
      title: l.title,
      q: l.q,
      options: l.options,
      why: l.why,
      body: (
        <>
          <figure>
            <LessonPicture id={id} labels={l.labels} lang={lang} />
            <figcaption>{fill(l.pic)}</figcaption>
          </figure>
          {l.text.map((p) => (
            <p key={p}>
              <LinkedText text={fill(p)} textLang={lang} lang={lang} seen={seen} loose />
            </p>
          ))}
          {id === "fees" && <FeeCalc words={w.calc} lang={lang} />}
          {id === "who" && (
            <p>
              <a href={`/safe?lang=${lang}`}>{guideIn(lang).safe.title} ›</a>
            </p>
          )}
        </>
      ),
    };
  });
  const { lesson, read, check, right, wrong, answer, next, later, end, today } = w;
  return (
    <main className="legal story-page learn" lang={lang}>
      {publicReading() && <KeepPage />}
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back">
          ← {makeT(lang)("sp.back")}
        </a>
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <Lessons lessons={lessons} words={{ lesson, read, check, right, wrong, answer, next, later, end, today }} lang={lang} />
      <p className="legal-updated">{w.note}</p>
      <GuideFoot lang={lang} on="start" />
    </main>
  );
}
