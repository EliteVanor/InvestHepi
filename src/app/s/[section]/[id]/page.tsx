/**
 * A story's own page (V_33): the whole card, rendered on the server, so it opens without the app, its preview
 * shows the story, and search engines and "print" get plain text. Reads the store only (lib/stories/page.ts):
 * no AI, no news fetch. An id that has no card answers 404 (not-found.tsx).
 */
import { PageLangs, ReadIn } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { IconArrow, IconEye, IconGlobe, IconHistory } from "@/components/Icons";
import { symName } from "@/components/labels";
import { stockPath } from "@/lib/stock/who";
import { arrow, fmtPct } from "@/lib/format";
import { Cited } from "@/components/cited";
import { Fixes } from "@/components/fixes";
import { DifferList } from "@/components/differ-list";
import { LinkedText } from "@/components/linked-text";
import { LocalTime, StoryActions, StoryTerms } from "@/components/story-page";
import { FollowButton } from "@/components/follow-button";
import { ThreadSteps } from "@/components/thread-steps";
import { saidDate } from "@/lib/said";
import { appUrl } from "@/lib/app-url";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, LANGUAGES, langInfo, type LangCode } from "@/lib/languages";
import { isFraud } from "@/lib/guide/fraud";
import { safeHttpUrl } from "@/lib/safe-url";
import { appStoryPath, linkSection, storyPath, type LinkSection } from "@/lib/stories/link";
import { PagePlayer } from "@/components/page-player";
import { cardParts, playWords } from "@/lib/play-queue";
import { PAGE_WORDS } from "@/lib/stories/page-words";
import { linkToSend, pageLang } from "@/lib/page-lang";
import { publicReading, readStoryPage } from "@/lib/stories/page";
import { pastView } from "@/lib/stories/past-view";
import { storyQuestions } from "@/lib/stories/questions";
import { CARD_TTL_SEC } from "@/lib/stories/store";
import { storyText } from "@/lib/stories/text";
import { clip, storyDomId } from "@/lib/stories/view";
import type { TermId } from "@/lib/terms/ids";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ section: string; id: string }>; searchParams: Promise<{ lang?: string | string[]; hl?: string | string[]; with?: string | string[] }> };

/** One read for the tags and the page. */
const read = cache((section: LinkSection, id: string, lang: string) => readStoryPage(section, id, lang));

async function open({ params, searchParams }: Props) {
  const { section: s, id: raw } = await params;
  const section = linkSection(s);
  if (!section || !publicReading()) notFound();
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {}
  const q = await searchParams;
  const w = q.with;
  const lang = pageLang(q, (await headers()).get("accept-language"));
  const r = await read(section, id, lang);
  if (r.kind === "gone") notFound();
  // The same story in a second language, next to the first (V_34): stored text only, like the page.
  const second = isLang(w) && w !== lang ? (w as LangCode) : null;
  return { section, id, lang, r, second };
}

const sectionKey = (s: LinkSection) => `sec.${s}` as MsgKey;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { section, id, lang, r } = await open(props);
  const t = makeT(lang);
  if (r.kind === "down") return { title: `${t("sp.down")} · InvestHepi`, robots: { index: false } };
  // What is left of a story after three days is for the reader who has its link, not for a search engine.
  if (r.kind === "short") return { title: `${r.step.title} · InvestHepi`, description: r.step.line, robots: { index: false } };
  const { card } = r.view;
  const description = clip(card.what, 200);
  const image = { url: `/s/${section}/${encodeURIComponent(id)}/image?lang=${lang}&v=${Date.parse(card.explainedAt) || 0}`, width: 1200, height: 630, alt: card.title };
  return {
    title: `${card.title} · InvestHepi`,
    description,
    ...(appUrl() ? { alternates: { canonical: storyPath(section, id) } } : {}),
    openGraph: { type: "article", siteName: "InvestHepi", title: card.title, description, url: linkToSend(storyPath(section, id), lang), locale: langInfo(lang).locale.replace("-", "_"), publishedTime: card.explainedAt, section: t(sectionKey(section)), images: [image] },
    twitter: { card: "summary_large_image", title: card.title, description, images: [image] },
    // The card is deleted after 3 days, so search engines are told when to drop the page.
    robots: { index: true, unavailable_after: new Date(Date.parse(card.explainedAt) + CARD_TTL_SEC * 1000).toISOString() },
  };
}

export default async function StoryPage(props: Props) {
  const { section, id, lang, r, second } = await open(props);
  const t = makeT(lang);
  const home = `/?s=${section}`;
  const top = (
    <nav className="sp-top" aria-label="InvestHepi">
      <a href={r.kind === "ok" && r.view.current ? appStoryPath(section, id) : home} className="legal-back">
        ← {t("sp.back")}
      </a>
      <span>{t(sectionKey(section))}</span>
      <ReadIn lang={lang} />
    </nav>
  );
  if (r.kind === "down")
    return (
      <main className="legal story-page" lang={lang}>
        {top}
        <h1>{t("sp.down")}</h1>
        <p>{t("sp.downBody")}</p>
        <p>{PAGE_WORDS[lang].noDays}</p>
      </main>
    );
  const words = PAGE_WORDS[lang];
  const nowOn = (now: NonNullable<NonNullable<typeof past>["now"]>) => (
    <li className="now">
      <LocalTime at={now.at} lang={lang} />
      <p lang={now.lang}>
        <b>
          <a href={now.href}>{now.title}</a>
        </b>{" "}
        {now.line}
      </p>
    </li>
  );
  const past = r.kind === "short" ? r.past : r.view.past;
  const followWords = { add: t("follow.add"), stop: t("follow.stop"), done: t("follow.done") };
  if (r.kind === "short")
    return (
      <main className="legal story-page" lang={lang}>
        {top}
        <article>
          <h1 lang={r.step.lang}>{r.step.title}</h1>
          <p className="legal-updated">
            <LocalTime at={r.step.at} lang={lang} text={t("sp.written")} />
          </p>
          <p className="sp-lead" lang={r.step.lang}>{r.step.line}</p>
          <p className="sp-note">{words.short}</p>
          {past!.now && (
            <p className="sp-note">
              {words.wentOn}. {past!.now.alive && <a href={storyPath(section, past!.now.id, lang)}>{words.newest} ›</a>}
            </p>
          )}
          <FollowButton story={{ id: past!.id, section, title: past!.now?.title ?? r.step.title, lang: past!.now?.lang ?? r.step.lang, seen: past!.now?.at ?? r.step.at }} words={followWords} />
          <h2 id="so-far">
            <IconHistory /> {t("story.soFar")}
          </h2>
          <ThreadSteps steps={[...past!.before, r.step]} lang={lang} words={words} here={id} now={past!.now ? nowOn(past!.now) : undefined} />
          <p>
            <a href={`/day/${saidDate(section, Date.parse(r.step.at))}?lang=${lang}`}>{words.thatDay} ›</a>
          </p>
        </article>
        <PageLangs lang={lang} />
      </main>
    );
  const { card, current, prev, next, sources } = r.view;
  const n = card.outlets.length;
  const like = pastView(card.past);
  const seen = new Set<TermId>();
  const linked = (text: string) => <LinkedText text={text} textLang={card.lang} lang={lang} seen={seen} />;
  const cited = (text: string, cites?: number[][]) => <Cited text={text} cites={cites} refs={card.cites?.refs} label={(n, outlet) => t("cite.open", { n, outlet })} draw={(piece) => linked(piece)} />;
  const other = second ? await read(section, id, second) : null;
  // A card that has no text in that language comes back as it was written: nothing to put next to it.
  const twin = other?.kind === "ok" && other.view.card.lang === second && card.lang !== second ? other.view.card : null;
  const beside = (text: string | undefined) =>
    twin && text ? (
      <span className="sp-twin" lang={twin.lang}>
        {text}
      </span>
    ) : null;
  const pairQuery = twin ? `&with=${second}` : "";
  const when = dateFmt(langInfo(lang).locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(card.explainedAt));
  return (
    <main className="legal story-page" lang={lang}>
      {top}
      <article lang={card.lang}>
        <div className="story-tags" lang={lang}>
          {card.kind === "interesting" && <span className="chip accent">{t("story.interesting")}</span>}
          <span className="chip">{n === 1 ? t("story.outlet1") : t("story.outlets", { n })}</span>
        </div>
        <h1>{card.title}</h1>
        {beside(twin?.title)}
        <p className="legal-updated" lang={lang}>
          <LocalTime at={card.explainedAt} lang={lang} text={t("sp.written")} />
        </p>
        {!current && (
          <p className="sp-note" lang={lang}>
            {t("sp.old", { date: when })} <a href={home}>{t("sp.today")} ›</a>
          </p>
        )}
        {card.lang !== lang && isLang(card.lang) && (
          <p className="sp-note" lang={lang}>
            {t("sp.otherLang", { lang: langInfo(lang).native, orig: langInfo(card.lang).native })}
          </p>
        )}
        <form className="sp-pair sp-screen" lang={lang}>
          <input type="hidden" name="lang" value={lang} />
          <label>
            <span>{words.pair}</span>
            <select name="with" defaultValue={second ?? ""}>
              <option value="">{words.one}</option>
              {LANGUAGES.filter((l) => l.code !== lang && l.code !== card.lang).map((l) => (
                <option key={l.code} value={l.code} lang={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </label>
          <button>{words.show}</button>
        </form>
        {second && !twin && card.lang !== second && (
          <p className="sp-note" role="status" lang={lang}>
            {words.noPair.replace("{lang}", langInfo(second).native)}
          </p>
        )}
        <PagePlayer items={cardParts(card, t, lang)} lang={lang} words={playWords(t)} />
        <div lang={lang}>
          <FollowButton
            story={{ id: past?.id ?? card.thread?.id ?? id, section, title: past?.now?.title ?? card.title, lang: past?.now?.lang ?? card.lang, seen: past?.now?.at ?? card.explainedAt, ...(r.view.sign ? { sign: r.view.sign } : {}) }}
            words={followWords}
          />
        </div>
        <p className="sp-lead" id={storyDomId("what")} tabIndex={-1}>{cited(card.what, card.cites?.what)}</p>
        {beside(twin?.what)}
        <h2 lang={lang}>{t("story.why")}</h2>
        <p id={storyDomId("why")} tabIndex={-1}>{cited(card.why, card.cites?.why)}</p>
        {beside(twin?.why)}
        {!!card.fixes?.length && (
          <div lang={lang}>
            <Fixes fixes={card.fixes} t={t} when={(at) => dateFmt(langInfo(lang).locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(at))} lang={lang} />
          </div>
        )}
        {card.differ && (
          <div lang={lang}>
            <DifferList said={card.differ} lang={lang} title={t("differ.title")} note={t("differ.note")} />
          </div>
        )}
        {past ? (
          <>
            <h2 lang={lang} id="so-far">
              <IconHistory /> {t("story.soFar")}
            </h2>
            {past.now && (
              <p className="sp-note" lang={lang}>
                {words.wentOn}. {past.now.alive && <a href={storyPath(section, past.now.id, lang)}>{words.newest} ›</a>}
              </p>
            )}
            <ThreadSteps
              steps={past.before.length ? past.before : [{ id: card.id, at: card.explainedAt, title: card.title, line: "", lang: card.lang, href: "" }]}
              lang={lang}
              words={words}
              here={id}
              now={
                <>
                  {past.before.length > 0 && (
                    <li className={past.now ? undefined : "now"}>
                      {past.now ? <LocalTime at={card.explainedAt} lang={lang} /> : <time dateTime={card.explainedAt} lang={lang}>{t("story.soFarNow")}</time>}
                      <p>{card.what}</p>
                    </li>
                  )}
                  {past.now && nowOn(past.now)}
                </>
              }
            />
          </>
        ) : (
          !!card.earlier?.length && (
            <>
              <h2 lang={lang}>
                <IconHistory /> {t("story.soFar")}
              </h2>
              <ol className="story-sofar">
                {[...card.earlier].reverse().map((e) => (
                  <li key={e.at}>
                    <LocalTime at={e.at} lang={lang} />
                    <p>{e.what}</p>
                  </li>
                ))}
                <li className="now">
                  <time dateTime={card.explainedAt} lang={lang}>{t("story.soFarNow")}</time>
                  <p>{card.what}</p>
                </li>
              </ol>
            </>
          )
        )}
        {card.markets.length > 0 && (
          <>
            <h2 lang={lang}>{t("story.markets")}</h2>
            <p className="legal-updated" lang={lang}>{t("sp.snapshot")}</p>
            <ul className="story-mkts sp-mkts">
              {card.markets.map((m) => (
                <li className="story-mkt" key={m.symbol}>
                  <a className="story-mkt-name stock-link" href={stockPath(m.symbol, lang)}>{symName(t, m.symbol)}</a>
                  {typeof m.changePct === "number" && Number.isFinite(m.changePct) ? <span className={`chip num ${m.changePct >= 0 ? "up" : "down"}`}>{fmtPct(m.changePct)}</span> : <span className={`chip ${m.direction}`}>{arrow(m.direction)}</span>}
                  <span className="story-mkt-text">
                    {linked(m.text)}
                    {beside(twin?.markets.find((x) => x.symbol === m.symbol)?.text)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {card.world && (
          <>
            <h2 lang={lang}>
              <IconGlobe /> {t("story.world")}
            </h2>
            <p id={storyDomId("world")} tabIndex={-1}>{linked(card.world)}</p>
            {beside(twin?.world)}
          </>
        )}
        {like.kind === "event" && (
          <>
            <h2 lang={lang}>
              <IconHistory /> {t("story.past")}
            </h2>
            <p>
              <b lang="en">
                {like.date} · {like.event}.
              </b>{" "}
              <span lang="en">{like.move}</span>
              {like.source && (
                <>
                  {" "}
                  <a href={like.source} target="_blank" rel="noreferrer" lang={lang}>
                    {t("story.source")}
                  </a>
                </>
              )}
              {like.data && <span className="muted" lang={lang}> {t("story.source")}: {like.data}</span>}
            </p>
            {like.different && (
              <p>
                <b lang={lang}>{t("story.different")}:</b> {like.different}
              </p>
            )}
          </>
        )}
        {card.watch && (
          <>
            <h2 lang={lang}>
              <IconEye /> {t("story.watch")}
            </h2>
            <p id={storyDomId("watch")} tabIndex={-1}>{linked(card.watch)}</p>
            {beside(twin?.watch)}
          </>
        )}
        {card.concepts.length > 0 && (
          <div className="sp-screen" lang={lang}>
            <h2>{t("story.concepts")}</h2>
            <StoryTerms concepts={card.concepts} lang={lang} words={{ loading: t("concept.loading"), missing: t("concept.missing"), failed: t("concept.failed") }} />
          </div>
        )}
        <h2 lang={lang}>{t("story.sources")}</h2>
        {sources.length ? (
          <ul className="story-sources">
            {sources.map((s, i) => {
              const href = safeHttpUrl(s.link);
              return (
                <li key={i}>
                  <span className="story-outlet">
                    {s.n && <span className="cite-n">{s.n}</span>}
                    {s.source}
                  </span>
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  ) : (
                    <span>{s.title}</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : card.cites ? (
          <ul className="story-sources">
            {card.cites.refs.map((r, i) => (
              <li key={r.id}>
                <a href={safeHttpUrl(r.link)} target="_blank" rel="noreferrer">
                  <span className="cite-n">{i + 1}</span>
                  {r.source}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>{card.outlets.join(" · ")}</p>
        )}
      </article>
      {isFraud(card.title, card.what) && (
        <a className="scam-link" href={`/safe?lang=${lang}`}>
          {t("safe.link")} ›
        </a>
      )}
      <p className="story-trust">
        {t("story.trust")} <a href={`/how?lang=${lang}`}>{t("story.howMade")}</a>
      </p>
      <StoryActions
        title={card.title}
        text={`${card.title}\n\n${card.what}`}
        full={storyText(card, t)}
        url={storyPath(section, id, lang)}
        lang={lang}
        words={{ share: t("story.share"), copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }}
      />
      {/* Ask AI answers from the current briefing's cards, so only a current story offers questions. */}
      {current && (
        <section className="sp-ask sp-screen" aria-labelledby="sp-ask">
          <h2 id="sp-ask">{t("ask.story")}</h2>
          <ul>
            {storyQuestions(card, t).map((q, i) => (
              <li key={q}>
                <a href={appStoryPath(section, id, i)} rel="nofollow">
                  {q} <IconArrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(prev || next) && (
        <nav className="sp-near sp-screen" aria-label={t("story.heading")}>
          {[prev && { ...prev, label: t("sp.prev") }, next && { ...next, label: t(current ? "sp.next" : "sp.today") }].map(
            (x) =>
              x && (
                <a key={x.id} href={`${storyPath(section, x.id, lang)}${pairQuery}`}>
                  <small>{x.label}</small>
                  {x.title}
                </a>
              ),
          )}
        </nav>
      )}
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
