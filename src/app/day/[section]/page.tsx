/**
 * V_34: a section's day on one page: the big picture and every story, with no menus, charts or script to wait for.
 * For paper, an old phone, a slow network, or slow reading. The stored briefing, or while there is none (or it is
 * over a day old) the grouped headlines the front page shows too (built at most every 15 minutes, no AI).
 */
import { inARow } from "@/lib/one-stop";
import { PageLangs, ReadIn } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LinkedText } from "@/components/linked-text";
import { EmbedCode } from "@/components/embed-code";
import { SharePicture } from "@/components/share-picture";
import { LocalTime, StoryActions } from "@/components/story-page";
import { dayView } from "@/lib/day-view";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { dayAsked, oldDay } from "@/lib/old-day/read";
import { DAY_WORDS } from "@/lib/old-day/words";
import { TODAY_ID, tellPath } from "@/lib/tell/path";
import { tellWords } from "@/lib/tell/words";
import { dayDigest } from "@/lib/tell/read";
import { safeHttpUrl } from "@/lib/safe-url";
import { LINK_SECTIONS, linkSection, storyPath } from "@/lib/stories/link";
import { pageMeta } from "@/lib/page-meta";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { dayPath, OldDayPage } from "@/components/old-day";
import { PagePlayer } from "@/components/page-player";
import { dayItems, playWords } from "@/lib/play-queue";
import { storyDomId } from "@/lib/stories/view";
import { PAGE_WORDS } from "@/lib/stories/page-words";
import type { TermId } from "@/lib/terms/ids";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Props = { params: Promise<{ section: string }>; searchParams: Promise<{ lang?: string | string[]; hl?: string | string[] }> };

const read = cache(dayDigest);

/** A section's day today, or (V_44) one calendar day of all three. */
async function open({ params, searchParams }: Props) {
  const asked = (await params).section;
  const section = linkSection(asked);
  const date = section ? null : dayAsked(asked);
  if ((!section && !date) || !publicReading()) notFound();
  const lang = pageLang(await searchParams, (await headers()).get("accept-language"));
  return { section, date, lang };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { section, date, lang } = await open(props);
  if (!section) {
    const title = dateFmt(langInfo(lang).locale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
    const d = await oldDay(date!, lang);
    return { ...pageMeta({ lang, at: (l) => dayPath(date!, l), title, description: DAY_WORDS[lang].meta.replace("{d}", title) }), ...(d?.said.length ? {} : { robots: { index: false } }) };
  }
  const title = `${PAGE_WORDS[lang].day}: ${makeT(lang)(`sec.${section}` as MsgKey)}`;
  return pageMeta({ lang, at: (l) => `/day/${section}?lang=${l}`, title, description: PAGE_WORDS[lang].dayNote, image: `/day/${section}/image?lang=${lang}&wide=1` });
}

export default async function DayPage(props: Props) {
  const { section, date, lang } = await open(props);
  if (!section) return <OldDayPage d={(await oldDay(date!, lang)) ?? { date: date!, ahead: false, said: [], down: true, moves: [], calls: [], planned: [], shut: [], early: [], late: [] }} lang={lang} />;
  const t = makeT(lang);
  const w = PAGE_WORDS[lang];
  const [d, numbers] = await Promise.all([read(section, lang), dayView(section, t, lang)]);
  const name = t(`sec.${section}` as MsgKey);
  const written = (isLang(d?.language) ? d.language : "en") as LangCode;
  const seen = new Set<TermId>();
  const linked = (text: string) => <LinkedText text={text} textLang={written} lang={lang} seen={seen} max={12} />;
  const cards = d?.stories ?? [];
  const plain = d?.plainStories ?? [];
  const titles = new Map((d?.news ?? []).map((n) => [n.id, n.title]));
  const full = [`${name}`, ...(numbers?.lines.map((l) => `• ${l.label}${l.value ? ` ${l.value}` : ""}: ${inARow(l.text)}`) ?? []), ...(d?.bigPicture ?? []).map((l) => `• ${l}`), ...cards.flatMap((c) => ["", c.title, c.what, `${t("story.why")}: ${c.why}`]), ...plain.map((s) => `• ${titles.get(s.headId) ?? s.title} (${s.outlets.join(", ")})`)].join("\n");
  const list = d ? dayItems({ digest: d, reading: "quick", lang, top: cards.length ? (d.bigPicture ?? []) : [], topLang: written, day: numbers }, t) : [];
  return (
    <main className="legal story-page day" lang={lang}>
      <nav className="sp-top" aria-label="InvestHepi">
        <a href={`/?s=${section}`} className="legal-back">
          ← {t("sp.back")}
        </a>
        <span className="day-tabs">
          {LINK_SECTIONS.map((s) => (
            <a key={s} href={`/day/${s}?lang=${lang}`} aria-current={s === section ? "page" : undefined}>
              {t(`sec.${s}` as MsgKey)}
            </a>
          ))}
        </span>
        <ReadIn lang={lang} />
      </nav>
      <h1>
        {w.day}: {name}
      </h1>
      {!d ? (
        <>
          <p className="sp-note">
            <b>{w.empty}.</b> {w.emptyBody}
          </p>
        </>
      ) : (
        <>
          <p className="legal-updated">
            <LocalTime at={d.generatedAt} lang={lang} text={t("sp.written")} />
          </p>
          <p className="legal-updated sp-screen">{w.dayNote}</p>
          <PagePlayer items={list} lang={lang} words={playWords(t)} />
          {numbers && (
            <section id={storyDomId("day")} tabIndex={-1} aria-labelledby="day-nums">
              <h2 id="day-nums">{numbers.title}</h2>
              <ul className="day-nums">
                {numbers.lines.map((l) => (
                  <li key={l.id}>
                    <b>
                      {l.term ? (
                        <a className="term" href={`/learn/${l.term}?lang=${lang}`}>
                          {l.label}
                        </a>
                      ) : (
                        l.label
                      )}
                      {l.value && `: ${l.value}`}
                      {l.unit && ` ${l.unit}`}
                    </b>
                    <br />
                    {inARow(l.text)} <small>({[l.day, l.source].filter(Boolean).join(" · ")})</small>
                  </li>
                ))}
              </ul>
              {numbers.missing && <p className="legal-updated">{numbers.missing}</p>}
            </section>
          )}
          <article lang={written}>
            {!!d.bigPicture?.length && cards.length > 0 && (
              <ul className="day-big" id={storyDomId("hero")} tabIndex={-1}>
                {d.bigPicture.map((l, i) => (
                  <li key={i}>{linked(l)}</li>
                ))}
              </ul>
            )}
            {cards.map((c) => (
              <section key={c.id} id={storyDomId(c.id)} tabIndex={-1}>
                <h2 className="day-title">
                  <a href={storyPath(section, c.id, lang)}>{c.title}</a>
                </h2>
                <p>{linked(c.what)}</p>
                <p>
                  <b lang={lang}>{t("story.why")}:</b> {linked(c.why)}
                </p>
                <p className="legal-updated">{c.outlets.join(" · ")}</p>
              </section>
            ))}
            {plain.length > 0 && (
              <p className="sp-note" lang={lang}>
                {t("plain.trust")}
              </p>
            )}
            {plain.map((s) => {
              const href = safeHttpUrl(s.links[0]?.link);
              const title = titles.get(s.headId) ?? s.title;
              return (
                <section key={s.id} id={storyDomId(s.id)} tabIndex={-1}>
                  <h2 className="day-title">{href ? <a href={href} rel="noreferrer">{title}</a> : title}</h2>
                  <p className="legal-updated">{s.outlets.join(" · ")}</p>
                </section>
              );
            })}
          </article>
          {cards.length > 0 && (
            <p className="story-trust">
              {t("story.trust")} <a href={`/how?lang=${lang}`}>{t("story.howMade")}</a>
            </p>
          )}
          <StoryActions title={`${w.day}: ${name}`} text={w.dayNote} full={full} url={`/day/${section}?lang=${lang}`} lang={lang} words={{ share: t("nav.share"), copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }} />
          <SharePicture url={`/day/${section}/image?lang=${lang}`} name={`investhepi-${section}-${d.generatedAt.slice(0, 10)}-${lang}.png`} words={{ share: tellWords(lang).day, failed: t("track.pictureFail") }} />
          {(cards[0] ?? plain[0]) && (
            <p className="sp-screen">
              <a className="day-sheet" href={`${tellPath(section, TODAY_ID, "class")}&lang=${lang}`}>
                {tellWords(lang).sheet}: {cards[0]?.title ?? titles.get(plain[0].headId) ?? plain[0].title} ›
              </a>
            </p>
          )}
          <EmbedCode src={`/embed?section=${section}&lang=${lang}`} words={{ title: tellWords(lang).embed, note: tellWords(lang).embedNote, copy: tellWords(lang).copy, copied: t("nav.copied") }} />
        </>
      )}
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
