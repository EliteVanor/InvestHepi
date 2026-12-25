"use client";

/**
 * v19 story cards (owner decision 5): title and outlet count, what happened and why it matters up
 * front; the effect on markets and on the world, a similar past event, what to watch, concepts and
 * sources behind one "More" button. Concept chips and marked words open a small sheet (terms.tsx). Pure logic lives in lib/stories/view.ts.
 */
import { newsLang } from "@/lib/news-lang";
import { useEffect, useState, type ReactNode } from "react";
import { safeHttpUrl } from "@/lib/safe-url";
import { isFraud } from "@/lib/guide/fraud";
import { langInfo } from "@/lib/languages";
import { linkSection, storyPath, type LinkSection } from "@/lib/stories/link";
import { storyQuestions } from "@/lib/stories/questions";
import type { Mark } from "@/lib/stories/seen";
import type { MsgKey } from "@/lib/i18n/core";
import { calmStories } from "@/lib/reading";
import { cardMembers, conceptSlug, marketChange, moveDay, storyDomId } from "@/lib/stories/view";
import type { StoryCard } from "@/lib/stories/types";
import type { Digest, Quote } from "@/lib/types";
import { REPORT_KINDS, type ReportKind } from "@/lib/reports-view";
import { nextBriefingRun } from "@/lib/timetable";
import { IconArrow, IconEye, IconGlobe, IconHistory, IconNews, IconSparkles } from "./Icons";
import { useAccount } from "./account";
import { symName } from "./labels";
import { optionalPart } from "./on-demand";
import { usePrefs } from "./prefs";
import { arrow, fmtPct } from "@/lib/format";
import { useSimpler } from "./simpler";
import { Cited } from "./cited";
import { Differ } from "./differ";
import { Fixes } from "./fixes";
import { QuickChip, StockLink } from "./stock-link";
import { focusStory } from "./story-links";
import { StoryTools } from "./story-tools";
import { useStoryMarks } from "./story-marks";
import { cutPieces, Marked, useMarks, useTermSheet, type OpenTerm } from "./terms";

const loadPast = () => import("./story-past").then((m) => m.Past);
const Past = optionalPart(loadPast);
/** Below every story, so it comes with its own file. */
const QuickCheck = optionalPart(() => import("./quick-check").then((m) => m.QuickCheck));

/** `past`: an older briefing opened from the history (no New / Updated marks, no quick check). `onAsk`: missing for readers who can't use Ask AI. */
export function StoryList({ digest, quotes, onTicker, past = false, onAsk, asked }: { asked?: string | null; digest: Digest; quotes: Quote[]; onTicker: (s: string) => void; past?: boolean; onAsk?: (q: string, c: StoryCard) => void }) {
  const { t, lang, reading } = usePrefs();
  const [openTerm, termSheet] = useTermSheet();
  const all = digest.stories ?? [];
  const calm = reading === "calm";
  const cards = calm ? calmStories(all, asked) : all;
  const marks = useStoryMarks(digest, !past && !calm);
  // The past-event block's code and library come once the page is quiet, so opening a card doesn't wait for them.
  useEffect(() => {
    const id = window.setTimeout(() => void loadPast().catch(() => {}), 3000);
    return () => window.clearTimeout(id);
  }, []);
  if (!cards.length) return null;
  return (
    <section className="stories" aria-labelledby="stories-h">
      <h2 className="section-label" id="stories-h">
        <IconNews /> {t("story.heading")}
      </h2>
      <p className="story-trust">
        {t("story.trust")} <a href={lang === "vi" ? "/about?lang=vi#honest" : "/about#honest"}>{t("story.howMade")}</a>
      </p>
      <SinceLastRead cards={cards} marks={marks} />
      {cards.map((c) => (
        <Story key={`${c.id}:${reading === "full"}`} card={c} startOpen={reading === "full"} mark={marks[c.id]} digest={digest} quotes={quotes} onTicker={onTicker} onAsk={onAsk} canSimplify={!past} textLang={digest.language ?? c.lang} onTerm={openTerm} />
      ))}
      {!past && !calm && <QuickCheck key={`${digest.section}:${digest.generatedAt}:${digest.language}`} stories={cards} seed={digest.generatedAt} quotes={quotes} />}
      {calm ? <CalmEnd more={all.length - cards.length} /> : <CaughtUp digest={digest} />}
      {termSheet}
    </section>
  );
}

/** "Since your last visit: 2 new · 1 updated", a tap jumps to the first one. */
function SinceLastRead({ cards, marks }: { cards: StoryCard[]; marks: Record<string, Mark> }) {
  const { t } = usePrefs();
  const marked = cards.filter((c) => marks[c.id]);
  if (!marked.length) return null;
  const n = marked.filter((c) => marks[c.id] === "new").length;
  const list = [n && t("story.sinceNew", { n }), marked.length - n && t("story.sinceUpdated", { n: marked.length - n })].filter(Boolean).join(" · ");
  return (
    <button className="story-since" onClick={() => focusStory(marked[0].id)}>
      <span>{t("story.sinceVisit", { list })}</span>
      <IconArrow />
    </button>
  );
}

const MARK = { new: "story.new", updated: "story.updated", corrected: "story.corrected" } as const satisfies Record<Mark, MsgKey>;

function Story({ card, startOpen, mark, digest, quotes, onTicker, onAsk, canSimplify, textLang, onTerm }: { card: StoryCard; startOpen: boolean; mark?: Mark; digest: Digest; quotes: Quote[]; onTicker: (s: string) => void; onAsk?: (q: string, c: StoryCard) => void; canSimplify: boolean; textLang: string; onTerm: OpenTerm }) {
  const { t, lang, timeAt } = usePrefs();
  const [open, setOpen] = useState(startOpen);
  // Story pages are public only in accounts mode (lib/stories/page.ts publicReading).
  const pages = useAccount().mode === "multi";
  const section = linkSection(digest.section);
  const n = card.outlets.length;
  const bodyId = `${storyDomId(card.id)}-more`;
  const easy = useSimpler(card, digest);
  // What a folded card shows comes first, so its words are the ones marked.
  const marks = useMarks([easy.what, easy.why, ...card.markets.map((m) => m.text), card.world, card.watch], textLang);
  const after = 2 + card.markets.length;
  // The simpler text has other sentences: its sources are the ones under "More".
  const cited = (text: string, i: number, cites?: number[][]) => (
    <Cited text={text} cites={easy.on ? undefined : cites} refs={card.cites?.refs} label={(n, outlet) => t("cite.open", { n, outlet })} draw={(piece, from) => <Marked text={piece} pieces={cutPieces(marks?.[i], from, piece.length)} onTerm={onTerm} />} />
  );
  const days = card.markets.map((m) => moveDay(quotes.find((q) => q.symbol === m.symbol)) ?? card.explainedAt.slice(0, 10));
  const oneDay = new Set(days).size === 1 ? days[0] : null;
  const day = (d: string) => new Intl.DateTimeFormat(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d));
  return (
    <article className="card story" id={storyDomId(card.id)} data-place={card.id} tabIndex={-1} aria-labelledby={`${storyDomId(card.id)}-h`}>
      <div className="story-tags">
        {mark && <span className={`chip mark ${mark}`}>{t(MARK[mark])}</span>}
        {card.kind === "interesting" && <span className="chip accent">{t("story.interesting")}</span>}
        <span className="chip" title={card.outlets.join(", ")}>
          {n === 1 ? t("story.outlet1") : t("story.outlets", { n })}
        </span>
      </div>
      <h3 className="story-title" id={`${storyDomId(card.id)}-h`}>
        {card.title}
      </h3>
      <p className="story-what">
        {cited(easy.what, 0, card.cites?.what)}
      </p>
      <p className="kv">
        <b>{t("story.why")}:</b> {cited(easy.why, 1, card.cites?.why)}
      </p>
      <Fixes fixes={card.fixes} t={t} when={(at) => timeAt(at, { day: true })} lang={lang} read={mark === "corrected"} />
      <Differ said={card.differ} />
      <p className="story-simple" role="status">
        {easy.line}
      </p>
      {isFraud(card.title, card.what) && (
        <a className="scam-link" href={`/safe?lang=${lang}`}>
          {t("safe.link")} ›
        </a>
      )}
      <div className="story-foot">
        <button className="story-toggle" aria-expanded={open} aria-controls={bodyId} aria-describedby={`${storyDomId(card.id)}-h`} onClick={() => setOpen((o) => !o)}>
          {open ? t("story.less") : t("story.more")}
          <IconArrow className={open ? "turned" : undefined} />
        </button>
        {easy.offered && canSimplify && (
          <button className="story-toggle" aria-pressed={easy.on} aria-disabled={easy.waiting} onClick={easy.toggle}>
            {t("story.simpler")}
          </button>
        )}
        <StoryTools id={card.id} digest={digest} title={card.title} text={card.what} />
      </div>
      {open && (
        <div className="story-more" id={bodyId}>
          <SoFar card={card} page={pages && section && card.thread ? `${storyPath(section, card.id, lang)}#so-far` : undefined} />
          {card.markets.length > 0 && (
            <div className="story-part">
              <h4>{t("story.markets")}</h4>
              {oneDay && <p className="story-day">{t("story.moves", { day: day(oneDay) })}</p>}
              <ul className="story-mkts">
                {card.markets.map((m, i) => (
                  <MarketLine key={m.symbol} m={m} day={oneDay ? undefined : t("story.move", { day: day(days[i]) })} text={<Marked text={m.text} pieces={marks?.[2 + i]} onTerm={onTerm} />} quote={quotes.find((q) => q.symbol === m.symbol)} onTicker={onTicker} from={section ? { section, id: card.id } : undefined} />
                ))}
              </ul>
            </div>
          )}
          {card.world && (
            <div className="story-part">
              <h4>
                <IconGlobe /> {t("story.world")}
              </h4>
              <p>
                <Marked text={card.world} pieces={marks?.[after]} onTerm={onTerm} />
              </p>
            </div>
          )}
          <Past past={card.past} />
          {card.watch && (
            <div className="story-part story-watch">
              <h4>
                <IconEye /> {t("story.watch")}
              </h4>
              <p>
                <Marked text={card.watch} pieces={marks?.[after + 1]} onTerm={onTerm} />
              </p>
            </div>
          )}
          {card.concepts.length > 0 && (
            <div className="story-part">
              <h4>{t("story.concepts")}</h4>
              <div className="story-concepts">
                {card.concepts.map((c) => (
                  <button key={c} className="concept-chip" onClick={() => onTerm(conceptSlug(c), c)} disabled={!conceptSlug(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Sources card={card} digest={digest} />
          {onAsk && (
            <div className="story-part">
              <h4>
                <IconSparkles /> {t("ask.story")}
              </h4>
              <div className="suggest">
                {storyQuestions(card, t).map((q) => (
                  <button key={q} onClick={() => onAsk(q, card)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {pages && section && (
            <a className="meta-link" href={storyPath(section, card.id, lang)}>
              {t("sp.page")} ›
            </a>
          )}
          <ReportProblem card={card} section={digest.section} />
        </div>
      )}
    </article>
  );
}

/** One market the story moves: today's change from the same current quote the strip shows (the card's snapshot only when there is none), never the model's. */
function MarketLine({ m, day, text, quote, onTicker, from }: { m: StoryCard["markets"][number]; day?: string; text: ReactNode; quote?: Quote; onTicker: (s: string) => void; from?: { section: LinkSection; id: string } }) {
  const { t } = usePrefs();
  const chg = marketChange(m, quote);
  return (
    <li className="story-mkt">
      <StockLink className="story-mkt-name" symbol={m.symbol} onQuick={onTicker} from={from}>
        {symName(t, m.symbol)}
      </StockLink>
      {typeof chg === "number" && Number.isFinite(chg) ? (
        <QuickChip symbol={m.symbol} name={symName(t, m.symbol)} onQuick={onTicker} className={`chip num ${chg >= 0 ? "up" : "down"}`}>
          {fmtPct(chg)}
        </QuickChip>
      ) : (
        <span className={`chip ${m.direction}`}>{arrow(m.direction)}</span>
      )}
      {/* An ETF stand-in is never a level: its % with "via <ETF>" (levelLabel's rule). */}
      {quote?.proxy && <span className="via" title={t("strip.via", { etf: quote.proxy })}>{t("strip.viaShort", { etf: quote.proxy })}</span>}
      {day && <span className="via">{day}</span>}
      <span className="story-mkt-text">{text}</span>
    </li>
  );
}

/** The small number that stands in the text for this report. */
const numberOf = (card: StoryCard, id: string) => {
  const i = card.cites?.refs.findIndex((r) => r.id === id) ?? -1;
  return i < 0 ? null : <span className="cite-n">{i + 1}</span>;
};

function Sources({ card, digest }: { card: StoryCard; digest: Digest }) {
  const { t } = usePrefs();
  const members = cardMembers(card, digest.news);
  return (
    <div className="story-part">
      <h4>{t("story.sources")}</h4>
      {members.length ? (
        <ul className="story-sources">
          {members.map((n) => {
            const href = safeHttpUrl(n.link);
            return (
              <li key={n.id}>
                <span className="story-outlet">{numberOf(card, n.id)}{n.source}</span>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" title={n.titleOrig} lang={newsLang(n)}>
                    {n.title}
                  </a>
                ) : (
                  <span>{n.title}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">{card.outlets.join(" · ")}</p>
      )}
    </div>
  );
}

/** "Story so far": what earlier versions of this card said, oldest first, then "Now". Only on re-explained cards. */
/** `page`: the story is older than this card, and its own page has every step. */
function SoFar({ card, page }: { card: StoryCard; page?: string }) {
  const { t, timeAt, lang, tz } = usePrefs();
  const day = (at: string) => new Intl.DateTimeFormat(langInfo(lang).locale, { month: "short", day: "numeric", timeZone: tz }).format(new Date(at));
  const earlier = card.earlier ?? [];
  if (!earlier.length && !page) return null;
  return (
    <div className="story-part">
      <h4>
        <IconHistory /> {t("story.soFar")}
      </h4>
      {earlier.length > 0 && <ol className="story-sofar">
        {[...earlier].reverse().map((e) => (
          <li key={e.at}>
            <time dateTime={e.at}>{timeAt(e.at, { day: true })}</time>
            <p>{e.what}</p>
          </li>
        ))}
        <li className="now">
          <time dateTime={card.explainedAt}>{t("story.soFarNow")}</time>
          <p>{card.what}</p>
        </li>
      </ol>}
      {page && (
        <a className="meta-link" href={page}>
          {t("follow.since", { day: day(card.thread!.since) })} ›
        </a>
      )}
    </div>
  );
}

/**
 * The end of the list: the reader has seen everything this update has, and knows when the next one comes
 * (research: readers value a clear "done" over an endless feed).
 */
function CaughtUp({ digest }: { digest: Digest }) {
  const { t, timeAt } = usePrefs();
  const cards = digest.stories ?? [];
  const outlets = new Set(cards.flatMap((c) => c.outlets)).size;
  const next = nextBriefingRun(digest.section, Date.now());
  return (
    <p className="story-done" role="note" data-place="end">
      <b>{t("story.done")}</b> {t("story.doneCount", { n: cards.length, m: outlets })}{" "}
      {t("story.doneUpdated", { time: timeAt(digest.generatedAt, { date: Date.now() - Date.parse(digest.generatedAt) > 12 * 3600_000 }) })}
      {next ? ` ${t("story.doneNext", { time: timeAt(next) })}` : ""}
      <DayLink section={digest.section} />
    </p>
  );
}

/** Calm ends here (V_37): no next update, no count of what is new. `more`: stories the other two ways would show. */
export function CalmEnd({ more }: { more: number }) {
  const { t } = usePrefs();
  return (
    <p className="story-done" role="note" data-place="end">
      <b>{t("calm.end")}</b> {more > 0 && t("calm.more", { n: more })}
    </p>
  );
}

/** To the section's day on one page. Those pages are public only in accounts mode (lib/stories/page.ts publicReading). */
export function DayLink({ section }: { section: Digest["section"] }) {
  const { t, lang } = usePrefs();
  const pages = useAccount().mode === "multi";
  if (!pages || !linkSection(section)) return null;
  return (
    <a className="day-link" href={`/day/${section}?lang=${lang}`}>
      {t("story.day")} ›
    </a>
  );
}

/** "Report a problem": what was wrong and an optional note, sent to the owner (POST /api/report). No AI. */
function ReportProblem({ card, section }: { card: StoryCard; section: Digest["section"] }) {
  const { t, api, lang } = usePrefs();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "limit">("idle");
  const formId = `${storyDomId(card.id)}-report`;
  if (state === "sent") return <p className="story-report-done" role="status">{t("report.thanks")}</p>;
  const send = async () => {
    if (!kind) return;
    setState("sending");
    try {
      await api("/api/report", { method: "POST", body: JSON.stringify({ section, storyId: card.id, title: card.title, kind, note, lang }) });
      setState("sent");
    } catch (e) {
      setState(/429|limit/.test(String((e as Error)?.message)) ? "limit" : "failed");
    }
  };
  return (
    <div className="story-report">
      <button className="meta-link" aria-expanded={open} aria-controls={formId} onClick={() => setOpen((o) => !o)}>
        {t("report.open")}
      </button>
      {open && (
        <div className="story-report-form" id={formId}>
          <div role="group" aria-label={t("report.what")} className="segmented">
            {REPORT_KINDS.map((k) => (
              <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {t(`report.${k}`)}
              </button>
            ))}
          </div>
          <textarea value={note} maxLength={300} rows={2} placeholder={t("report.note")} aria-label={t("report.note")} onChange={(e) => setNote(e.target.value)} />
          <div className="story-report-row">
            <button className="btn-primary" disabled={!kind || state === "sending"} onClick={send}>
              {state === "sending" ? t("report.sending") : t("report.send")}
            </button>
            {(state === "failed" || state === "limit") && (
              <span className="bad" role="alert">
                {t(state === "limit" ? "report.limit" : "report.failed")}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
