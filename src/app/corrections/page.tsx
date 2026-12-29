/** V_48: cards that changed what they had said, 30 days (lib/stories/fixes.ts). One read in 5 minutes, no AI. */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { GuideFoot } from "@/components/guide-foot";
import { ReadIn } from "@/components/page-langs";
import { HOW } from "@/lib/how/words";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo, type LangCode } from "@/lib/languages";
import { pageLang } from "@/lib/page-lang";
import { pageMeta } from "@/lib/page-meta";
import { saidDate } from "@/lib/said";
import { storeDown } from "@/lib/store";
import { linkSection, storyPath } from "@/lib/stories/link";
import { allFixes, publicReading } from "@/lib/stories/page";
import { CARD_TTL_SEC } from "@/lib/stories/store";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[]; hl?: string | string[] }> };
const langOf = async ({ searchParams }: Props): Promise<LangCode> => pageLang(await searchParams, (await headers()).get("accept-language"));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  return pageMeta({ lang, at: (l) => `/corrections?lang=${l}`, title: HOW[lang].fixes, description: HOW[lang].fixesIntro });
}

export default async function CorrectionsPage(props: Props) {
  if (!publicReading()) notFound();
  const lang = await langOf(props);
  const t = makeT(lang);
  const w = HOW[lang];
  const now = Date.now();
  const list = await allFixes(now).catch(() => null);
  const down = !!storeDown();
  const date = dateFmt(langInfo(lang).locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  return (
    <main className="legal story-page learn" lang={lang}>
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back">
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{w.fixes}</h1>
      <p>{w.fixesIntro}</p>
      {down ? (
        <p>{w.down}</p>
      ) : !list?.length ? (
        <p>{w.noFixes}</p>
      ) : (
        <>
          {list.some((c) => c.lang !== lang) && <p className="legal-updated">{w.asWritten}</p>}
          <ul className="fix-list">
            {list.map((c) => {
              const section = linkSection(c.section);
              if (!section) return null;
              // The card is kept for three days, its day for longer.
              const href = now - Date.parse(c.at) < CARD_TTL_SEC * 1000 ? storyPath(section, c.id, lang) : `/day/${saidDate(section, Date.parse(c.at))}?lang=${lang}`;
              return (
                <li key={`${c.section}${c.id}${c.at}${c.by}`}>
                  <small>
                    {date.format(new Date(c.at))} UTC · {t(`sec.${section}` as MsgKey)}
                  </small>
                  <h2 lang={c.titleLang ?? c.lang}>{c.title}</h2>
                  {c.text ? (
                    <p lang={c.lang}>{c.text}</p>
                  ) : (
                    <p className="was-now">
                      <span>
                        {t("fix.was")} <q lang={c.lang}>{c.was}</q>
                      </span>
                      <span>
                        {t("fix.now")} <q lang={c.lang}>{c.now}</q>
                      </span>
                    </p>
                  )}
                  <p>
                    <small>{w.by[c.by]}</small>
                  </p>
                  <a href={href}>{w.open} ›</a>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <GuideFoot lang={lang} on="corrections" />
    </main>
  );
}
