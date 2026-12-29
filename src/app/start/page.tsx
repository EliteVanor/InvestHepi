/**
 * V_36: seven short lessons for someone who has never invested, on one page: it reads without scripts, and once
 * opened it opens again without a network. The words are in lib/guide/<lang>.ts. No product is named.
 */
import { ReadIn } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { FeeCalc } from "@/components/fee-calc";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { LessonPicture } from "@/components/lesson-picture";
import { Lessons } from "@/components/lessons";
import { Listen } from "@/components/listen";
import { LinkedText } from "@/components/linked-text";
import { guideIn } from "@/lib/guide/all";
import { feeExample } from "@/lib/guide/fees";
import { LESSONS } from "@/lib/guide/types";
import { makeT } from "@/lib/i18n";
import { LONG_WORDS } from "@/lib/long/words";
import { langInfo, type LangCode } from "@/lib/languages";
import { pageMeta } from "@/lib/page-meta";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import type { TermId } from "@/lib/terms/ids";
import { numFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[]; hl?: string | string[] }> };

async function langOf({ searchParams }: Props): Promise<LangCode> {
  return pageLang(await searchParams, (await headers()).get("accept-language"));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  return pageMeta({ lang, at: (l) => `/start?lang=${l}`, title: guideIn(lang).start.title, description: guideIn(lang).start.intro });
}

export default async function StartPage(props: Props) {
  const lang = await langOf(props);
  const t = makeT(lang);
  const w = guideIn(lang).start;
  const ex = feeExample();
  const num = (x: number) => numFmt(langInfo(lang).locale).format(x);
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
          <Listen text={[l.title, ...l.text.map(fill)].join("\n")} lang={lang} words={{ listen: t("nav.listen"), stop: t("nav.stop") }} />
          {l.text.map((p) => (
            <p key={p}>
              <LinkedText text={fill(p)} textLang={lang} lang={lang} seen={seen} loose />
            </p>
          ))}
          {id === "fees" && <FeeCalc words={w.calc} lang={lang} />}
          {id === "risk" && (
            <p>
              <a href={`/long?lang=${lang}`}>
                {LONG_WORDS[lang].title}: {LONG_WORDS[lang].fallsTitle} ›
              </a>
            </p>
          )}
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
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <Lessons lessons={lessons} words={{ lesson, read, check, right, wrong, answer, next, later, end, today }} lang={lang} />
      <p className="legal-updated">{w.note}</p>
      <GuideFoot lang={lang} on="start" />
    </main>
  );
}
