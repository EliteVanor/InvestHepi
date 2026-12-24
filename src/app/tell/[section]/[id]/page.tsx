/**
 * V_45: a story told to somebody else. `/tell/<section>/<id>`: large words and what it can mean at home, for a parent who gets
 * the link. `?to=class`: one sheet for a class, questions on the front and answers on the back. `today` instead of an id is the
 * section's first story. Made by code (lib/tell/make.ts) from what the page has; no menus, no script needed.
 */
import "../../../styles/tell.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageLangs, ReadIn } from "@/components/page-langs";
import { LocalTime, StoryActions } from "@/components/story-page";
import { SharePicture } from "@/components/share-picture";
import { appUrl } from "@/lib/app-url";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { pageLang } from "@/lib/page-lang";
import { pageMeta } from "@/lib/page-meta";
import { linkSection, STORY_ID_RE, storyPath, type LinkSection } from "@/lib/stories/link";
import { publicReading } from "@/lib/stories/page";
import { clip } from "@/lib/stories/view";
import { tell, tellText } from "@/lib/tell/make";
import { pageTo, tellImage, tellPath, TODAY_ID } from "@/lib/tell/path";
import { readTell } from "@/lib/tell/read";
import { tellWords } from "@/lib/tell/words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Props = { params: Promise<{ section: string; id: string }>; searchParams: Promise<{ lang?: string | string[]; hl?: string | string[]; to?: string | string[] }> };
const read = cache((section: LinkSection, id: string, lang: LangCode) => readTell(section, id, makeT(lang), lang));

async function open({ params, searchParams }: Props) {
  const { section: s, id } = await params;
  const section = linkSection(s);
  if (!section || !STORY_ID_RE.test(id) || !publicReading()) notFound();
  const q = await searchParams;
  const lang = pageLang(q, (await headers()).get("accept-language"));
  return { section, id, lang, to: pageTo(q.to), r: await read(section, id, lang) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { section, id, lang, to, r } = await open(props);
  const w = tellWords(lang);
  // Copies of a story for one reader: the story's own page is the one to find.
  const robots = { index: false };
  if (r.kind !== "ok") return { title: `${r.kind === "gone" ? w.gone : makeT(lang)("sp.down")} · InvestHepi`, robots };
  const told = tell(r.story, makeT(lang), lang);
  return { ...pageMeta({ lang, at: (l) => `${tellPath(section, id, to)}${to === "class" ? "&" : "?"}lang=${l}`, title: told.title, description: clip([...told.what, ...told.home].join(" "), 200), image: r.page ? `/s/${section}/${encodeURIComponent(r.story.id)}/image?lang=${lang}` : undefined, type: "article" }), robots };
}

export default async function TellPage(props: Props) {
  const { section, id, lang, to, r } = await open(props);
  const t = makeT(lang);
  const w = tellWords(lang);
  const day = `/day/${section}?lang=${lang}`;
  const nav = (
    <nav className="sp-top" aria-label="InvestHepi">
      <a href={r.kind === "ok" && r.page ? storyPath(section, r.story.id, lang) : `/?s=${section}`} className="legal-back">
        ← {t("sp.back")}
      </a>
      <span>{t(`sec.${section}` as MsgKey)}</span>
      <ReadIn lang={lang} />
    </nav>
  );
  // Not a 404: not-found.tsx would know neither the link's language nor its section, and nobody indexes this page.
  if (r.kind !== "ok")
    return (
      <main className="legal story-page tell-big" lang={lang}>
        {nav}
        <h1>{r.kind === "gone" ? w.gone : t("sp.down")}</h1>
        <p>{r.kind === "gone" ? w.goneBody : t("sp.downBody")}</p>
        {r.kind === "gone" && (
          <ul className="tell-more">
            <li><a href={`${tellPath(section, TODAY_ID, to)}${to === "class" ? "&" : "?"}lang=${lang}`}>{w.top} ›</a></li>
            <li><a href={day}>{w.today} ›</a></li>
          </ul>
        )}
        <PageLangs lang={lang} />
      </main>
    );
  const { story } = r;
  const d = tell(story, t, lang);
  const wrongLang = d.written !== lang && isLang(d.written) && d.explained && <p className="sp-note">{t("sp.otherLang", { lang: langInfo(lang).native, orig: langInfo(d.written as LangCode).native })}</p>;
  // The address people send: the story's own page while it has one, else the day's (a headline's id is gone tomorrow).
  const send = r.page ? tellPath(section, story.id, to) : `/day/${section}`;
  const actions = (
    <StoryActions title={d.title} text={tellText(d, to, t, lang)} full={tellText(d, to, t, lang)} url={send} lang={lang} words={{ share: w.send, copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }} />
  );
  const foot = (
    <>
      <ul className="tell-more sp-screen">
        {r.page && <li><a href={storyPath(section, story.id, lang)}>{w.more} ›</a></li>}
        <li><a href={`${tellPath(section, id, to === "class" ? "parents" : "class")}${to === "class" ? "?" : "&"}lang=${lang}`}>{to === "class" ? `${w.parents}: ${w.parentsNote}` : `${w.class}: ${w.classNote}`} ›</a></li>
        <li><a href={day}>{w.today} ›</a></li>
      </ul>
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <a href={`/safe?lang=${lang}`}>{t("safe.link")}</a> · <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </>
  );
  const heads = story.heads.length > 0 && (
    <ul className="tell-heads" lang={section === "vn" ? "vi" : "en"}>
      {story.heads.map((h) => (
        <li key={h.source}>
          <b>{h.source}:</b> {h.title}
        </li>
      ))}
    </ul>
  );
  if (to === "class")
    return (
      <main className="legal story-page tell-sheet" lang={lang}>
        {nav}
        <section className="ts-side">
          <p className="ts-top">
            <span>InvestHepi · {w.sheet}</span>
            <span className="ts-blank">{w.name}:</span>
            <span className="ts-blank short">{w.date}:</span>
          </p>
          <h1 lang={d.written}>{d.title}</h1>
          <p className="legal-updated">
            {d.by} {d.date}
          </p>
          {wrongLang}
          {d.what.map((x) => (
            <p key={x} lang={d.written}>
              {x}
            </p>
          ))}
          {!d.explained && <p>{w.only}</p>}
          {heads}
          {d.words.length > 0 && (
            <>
              <h2>{w.words}</h2>
              <dl className="ts-words">
                {d.words.map((x) => (
                  <div key={x.name}>
                    <dt>{x.name}</dt>
                    <dd>{x.plain}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <h2>{w.questions}</h2>
          <ol className="ts-ask">
            {d.questions.map((x) => (
              <li key={x.q}>
                {x.q}
                <span className="ts-lines" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} />
                  ))}
                </span>
              </li>
            ))}
          </ol>
          <p className="ts-print">{w.back}</p>
        </section>
        <section className="ts-side ts-back">
          <h2>{w.answers}</h2>
          <ol className="ts-answers">
            {d.questions.map((x) => (
              <li key={x.q}>
                <b>{x.q}</b>
                <span lang={d.explained ? d.written : lang}>{x.a}</span>
              </li>
            ))}
          </ol>
          <h2>{w.teacher}</h2>
          <p>{d.explained ? w.teacherAi : w.teacherPlain}</p>
          <h2>{w.home}</h2>
          {d.home.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <p className="story-trust">
            {d.explained && t("story.trust")} {w.info}
          </p>
          {appUrl() && <p className="ts-print">{`${appUrl()!.replace(/^https?:\/\//, "")}${r.page ? storyPath(section, story.id) : `/day/${section}`}`}</p>}
        </section>
        {actions}
        {foot}
      </main>
    );
  return (
    <main className="legal story-page tell-big" lang={lang}>
      {nav}
      <h1 lang={d.written}>{d.title}</h1>
      <p className="legal-updated">
        <LocalTime at={story.at} lang={lang} />
      </p>
      {wrongLang}
      <h2>{w.happened}</h2>
      {d.what.map((x) => (
        <p key={x} lang={d.written}>
          {x}
        </p>
      ))}
      {!d.explained && <p>{w.only}</p>}
      {heads}
      <h2>{w.home}</h2>
      {d.home.map((x) => (
        <p key={x}>{x}</p>
      ))}
      {d.numbers.length > 0 && (
        <>
          <h2>{w.numbers}</h2>
          {d.numbers.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </>
      )}
      <p>{d.by}</p>
      <p className="tell-warn">
        {w.info} {w.scam} <a href={`/safe?lang=${lang}`}>{t("safe.link")} ›</a>
      </p>
      {d.explained && <p className="story-trust">{t("story.trust")}</p>}
      {actions}
      <SharePicture url={tellImage(section, id, lang)} name={`investhepi-${section}-${lang}.png`} words={{ share: w.picture, failed: t("track.pictureFail") }} />
      {foot}
    </main>
  );
}
