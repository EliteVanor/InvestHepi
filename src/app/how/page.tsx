/** V_48: how this site is made: what AI writes, what code checks, what people do, and the record so far (words in lib/how/words.ts). */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { ReadIn } from "@/components/page-langs";
import { callRecord } from "@/lib/how/read";
import { HOW, JOINS_READ } from "@/lib/how/words";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo, type LangCode } from "@/lib/languages";
import { fillIn } from "@/lib/one-stop";
import { pageLang } from "@/lib/page-lang";
import { pageMeta } from "@/lib/page-meta";
import { storeDown } from "@/lib/store";
import { allFixes, publicReading } from "@/lib/stories/page";
import { PAST_EVENTS } from "@/lib/stories/past";
import { EARLY_CALLS } from "@/lib/track-view";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[]; hl?: string | string[] }> };
const langOf = async ({ searchParams }: Props): Promise<LangCode> => pageLang(await searchParams, (await headers()).get("accept-language"));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  return pageMeta({ lang, at: (l) => `/how?lang=${l}`, title: HOW[lang].title, description: HOW[lang].intro });
}

export default async function HowPage(props: Props) {
  const lang = await langOf(props);
  const t = makeT(lang);
  const w = HOW[lang];
  const { locale } = langInfo(lang);
  const say = (s: string, more = {}) => fillIn(s, { past: PAST_EVENTS.length, simpler: t("story.simpler"), ask: t("ask.title"), differ: t("differ.title"), report: t("report.open"), ...more });
  const list = (items: string[]) => <ul>{items.map((s) => <li key={s}>{say(s)}</li>)}</ul>;
  const open = publicReading();
  const now = Date.now();
  const [rows, fixes] = open ? await Promise.all([callRecord(now), allFixes(now).catch(() => null)]) : [null, null];
  const down = open && (rows === null || !!storeDown());
  const pct = (x: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(x);
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${JOINS_READ.month}-15`));
  return (
    <main className="legal story-page learn" lang={lang}>
      {open && <KeepPage />}
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back">
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <h2>{w.way}</h2>
      <ol className="how-steps">
        {w.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <h2>{w.ai}</h2>
      {list(w.aiList)}
      <h2>{w.check}</h2>
      {list(w.checkList)}
      <p>
        <b>{w.gap}</b>
      </p>
      <h2>{w.code}</h2>
      {list(w.codeList)}
      <h2>{w.people}</h2>
      {list(w.peopleList)}
      <h2 id="record">{w.record}</h2>
      {open && down && <p>{w.down}</p>}
      {open && !down && (
        <>
          <p>{w.recordNote}</p>
          {rows!.length ? (
            <ul>
              {rows!.map((r) => (
                <li key={r.section}>
                  <b>
                    {t(`sec.${r.section}` as MsgKey)}: {pct(r.rate)}
                  </b>{" "}
                  {t("track.dirRateDays", { n: r.calls, days: r.days })}, {t("track.likely", { lo: Math.round(r.low * 100), hi: Math.round(r.high * 100) })}. {t("track.alwaysUp")}: {pct(r.base)}.{r.days < EARLY_CALLS && ` ${t("track.early")}.`}
                </li>
              ))}
            </ul>
          ) : (
            <p>{w.noCalls}</p>
          )}
          <p className="legal-updated">{fillIn(w.asOf, { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(now)) })}</p>
        </>
      )}
      <p>{fillIn(w.joins, { n: JOINS_READ.n, bad: JOINS_READ.bad, month })}</p>
      {open && !down && (
        <p>
          {fixes?.length ? fillIn(w.fixCount, { n: fixes.length }) : w.noFixes} <a href={`/corrections?lang=${lang}`}>{w.fixes} ›</a>
        </p>
      )}
      {open && (
        <p>
          <a href={`/outlets?lang=${lang}`}>{w.outlets} ›</a>
        </p>
      )}
      <h2>{w.wrong}</h2>
      {list(w.wrongList)}
      <GuideFoot lang={lang} on="how" />
    </main>
  );
}
