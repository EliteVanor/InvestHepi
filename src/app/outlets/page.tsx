/** V_48: the outlets in our stories, and one outlet's stories (`?o=`). Counts, no ratings (lib/outlets.ts). */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { GuideFoot } from "@/components/guide-foot";
import { ReadIn } from "@/components/page-langs";
import { HOW } from "@/lib/how/words";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo, type LangCode } from "@/lib/languages";
import { fillIn } from "@/lib/one-stop";
import { loadOutlets, OUTLET_DAYS } from "@/lib/outlets";
import { pageLang } from "@/lib/page-lang";
import { pageMeta } from "@/lib/page-meta";
import { publicReading } from "@/lib/stories/page";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[]; hl?: string | string[]; o?: string | string[] }> };
const langOf = async ({ searchParams }: Props): Promise<LangCode> => pageLang(await searchParams, (await headers()).get("accept-language"));
/** Most rows with a name; the outlets with one story beyond them are only counted. */
const MOST = 40;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  const one = !!(await props.searchParams).o;
  return { ...pageMeta({ lang, at: (l) => `/outlets?lang=${l}`, title: HOW[lang].outlets, description: fillIn(HOW[lang].outletsIntro, { n: OUTLET_DAYS }) }), ...(one ? { robots: { index: false } } : {}) };
}

export default async function OutletsPage(props: Props) {
  if (!publicReading()) notFound();
  const lang = await langOf(props);
  const t = makeT(lang);
  const w = HOW[lang];
  const o = (await props.searchParams).o;
  const all = await loadOutlets();
  const one = typeof o === "string" ? all?.find((x) => x.name === o) : undefined;
  if (o !== undefined && all && !one) notFound();
  const shown = all?.filter((x, i) => i < MOST || x.stories.length > 1) ?? [];
  const date = dateFmt(langInfo(lang).locale, { month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <main className="legal story-page learn" lang={lang}>
      <nav className="sp-top" aria-label="InvestHepi">
        <a href={o ? `/outlets?lang=${lang}` : "/"} className="legal-back">
          ← {o ? w.allOutlets : t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{one ? one.name : w.outlets}</h1>
      <p>{fillIn(w.outletsIntro, { n: OUTLET_DAYS })}</p>
      {!all ? (
        <p>{w.down}</p>
      ) : one ? (
        <>
          <p>
            {w.stories}: <b>{one.stories.length}</b> · {w.alone}: <b>{one.alone}</b> · {one.sections.map((s) => `${t(`sec.${s.section}` as MsgKey)} ${s.n}`).join(" · ")}
          </p>
          <p className="legal-updated">{w.aloneNote}</p>
          <h2>{w.itsStories}</h2>
          <ul>
            {one.stories.map((s) => (
              <li key={`${s.section}${s.id}`}>
                <a href={`/day/${s.date}?lang=${lang}`} lang={s.lang}>
                  {s.title}
                </a>{" "}
                <small>
                  {date.format(new Date(`${s.date}T12:00:00Z`))} · {t(`sec.${s.section}` as MsgKey)}
                  {s.alone && ` · ${w.alone}`}
                </small>
              </li>
            ))}
          </ul>
        </>
      ) : !all.length ? (
        <p>{w.noStories}</p>
      ) : (
        <>
          <table className="outlets">
            <thead>
              <tr>
                <th scope="col">{w.outlet}</th>
                <th scope="col">{w.stories}</th>
                <th scope="col">{w.alone}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => (
                <tr key={x.name}>
                  <th scope="row">
                    <a href={`/outlets?lang=${lang}&o=${encodeURIComponent(x.name)}`} rel="nofollow">
                      {x.name}
                    </a>
                    <small>{x.sections.map((s) => `${t(`sec.${s.section}` as MsgKey)} ${s.n}`).join(" · ")}</small>
                  </th>
                  <td>{x.stories.length}</td>
                  <td>{x.alone}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {all.length > shown.length && <p>{fillIn(w.oneEach, { n: all.length - shown.length })}</p>}
          <p className="legal-updated">{w.aloneNote}</p>
        </>
      )}
      <GuideFoot lang={lang} on="outlets" />
    </main>
  );
}
