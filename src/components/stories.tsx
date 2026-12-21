"use client";

/**
 * v19 story cards (owner decision 5): title and outlet count, what happened and why it matters up
 * front; the effect on markets and on the world, a similar past event, what to watch, concepts and
 * sources behind one "More" button. Concept chips open a small sheet (fetched on tap from
 * /api/concepts). Pure logic lives in lib/stories/view.ts.
 */
import { useEffect, useState } from "react";
import { safeHttpUrl } from "@/lib/safe-url";
import { linkSection, storyPath, storyUrl } from "@/lib/stories/link";
import { storyQuestions } from "@/lib/stories/questions";
import { buildQuiz } from "@/lib/stories/quiz";
import type { Mark } from "@/lib/stories/seen";
import { cardMembers, conceptSlug, marketChange, storyDomId } from "@/lib/stories/view";
import type { StoryCard } from "@/lib/stories/types";
import type { Digest, Quote } from "@/lib/types";
import { REPORT_KINDS, type ReportKind } from "@/lib/reports-view";
import { nextBriefingRun } from "@/lib/timetable";
import { IconArrow, IconEye, IconGlobe, IconHistory, IconNews, IconShare, IconSparkles } from "./Icons";
import { useAccount } from "./account";
import { symName } from "./labels";
import { onDemand, optionalPart } from "./on-demand";
import { usePrefs } from "./prefs";
import { Sheet, arrow, fmtPct } from "./primitives";
import { shareText } from "./share";
import { cachedConcept, focusStory, loadConcept, type ConceptView } from "./story-links";
import { useStoryMarks } from "./story-marks";
import { useToast } from "./toast";

const loadPast = () => import("./story-past").then((m) => m.Past);
const Past = optionalPart(loadPast);
const Quiz = onDemand(() => import("./quiz").then((m) => m.Quiz));

/** `past`: an older briefing opened from the history (no New / Updated marks, no quick check). `onAsk`: missing for readers who can't use Ask AI. */
export function StoryList({ digest, quotes, onTicker, past = false, onAsk }: { digest: Digest; quotes: Quote[]; onTicker: (s: string) => void; past?: boolean; onAsk?: (q: string, c: StoryCard) => void }) {
  const { t, lang } = usePrefs();
  const [concept, setConcept] = useState<{ term: string; slug: string } | null>(null);
  const cards = digest.stories ?? [];
  const marks = useStoryMarks(digest, !past);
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
        <Story key={c.id} card={c} mark={marks[c.id]} digest={digest} quotes={quotes} onTicker={onTicker} onAsk={onAsk} onConcept={(term) => setConcept({ term, slug: conceptSlug(term) })} />
      ))}
      {!past && <QuickCheck key={`${digest.section}:${digest.generatedAt}:${digest.language}`} digest={digest} quotes={quotes} />}
      <CaughtUp digest={digest} />
      {concept && <ConceptSheet term={concept.term} slug={concept.slug} onClose={() => setConcept(null)} />}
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

/** The end of the read: up to 3 questions built from these cards (lib/stories/quiz.ts). Its code loads on Start. */
function QuickCheck({ digest, quotes }: { digest: Digest; quotes: Quote[] }) {
  const { t } = usePrefs();
  const [started, setStarted] = useState(false);
  // Fixed when it appears: a price tick or a re-render must not change a question being answered.
  const [questions] = useState(() => buildQuiz(digest.stories ?? [], digest.generatedAt));
  if (!questions.length) return null;
  return (
    <section className="card quiz" aria-labelledby="quiz-h">
      <h2 className="card-title" id="quiz-h">{t("quiz.title")}</h2>
      {started ? (
        <Quiz
          onClose={() => setStarted(false)}
          questions={questions}
          titles={Object.fromEntries((digest.stories ?? []).map((c) => [c.id, c.title]))}
          changeOf={(symbol, snapshot) => marketChange({ changePct: snapshot }, quotes.find((q) => q.symbol === symbol))}
        />
      ) : (
        <div className="quiz-intro">
          <p>{t("quiz.intro", { n: questions.length })}</p>
          <button className="btn-primary" onClick={() => setStarted(true)}>{t("quiz.start")}</button>
        </div>
      )}
    </section>
  );
}

function Story({ card, mark, digest, quotes, onTicker, onAsk, onConcept }: { card: StoryCard; mark?: Mark; digest: Digest; quotes: Quote[]; onTicker: (s: string) => void; onAsk?: (q: string, c: StoryCard) => void; onConcept: (term: string) => void }) {
  const { t, lang } = usePrefs();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  // Story pages are public only in accounts mode (lib/stories/page.ts publicReading).
  const pages = useAccount().mode === "multi";
  const section = linkSection(digest.section);
  const n = card.outlets.length;
  const share = async () => {
    const r = await shareText({ title: card.title, text: `${card.title}\n\n${card.what}`, url: storyUrl(window.location.origin, digest.section, card.id, { pages, lang }) });
    if (r === "copied") toast(t("nav.copied"));
  };
  const bodyId = `${storyDomId(card.id)}-more`;
  return (
    <article className="card story" id={storyDomId(card.id)} tabIndex={-1} aria-labelledby={`${storyDomId(card.id)}-h`}>
      <div className="story-tags">
        {mark && <span className={`chip mark ${mark}`}>{t(mark === "new" ? "story.new" : "story.updated")}</span>}
        {card.kind === "interesting" && <span className="chip accent">{t("story.interesting")}</span>}
        <span className="chip" title={card.outlets.join(", ")}>
          {n === 1 ? t("story.outlet1") : t("story.outlets", { n })}
        </span>
      </div>
      <h3 className="story-title" id={`${storyDomId(card.id)}-h`}>
        {card.title}
      </h3>
      <p className="story-what">{card.what}</p>
      <p className="kv">
        <b>{t("story.why")}:</b> {card.why}
      </p>
      <div className="story-foot">
        <button className="story-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
          {open ? t("story.less") : t("story.more")}
          <IconArrow className={open ? "turned" : undefined} />
        </button>
        <button className="icon-btn story-share" onClick={share} aria-label={t("story.share")} title={t("story.share")}>
          <IconShare />
        </button>
      </div>
      {open && (
        <div className="story-more" id={bodyId}>
          <SoFar card={card} />
          {card.markets.length > 0 && (
            <div className="story-part">
              <h4>{t("story.markets")}</h4>
              <ul className="story-mkts">
                {card.markets.map((m) => (
                  <MarketLine key={m.symbol} m={m} quote={quotes.find((q) => q.symbol === m.symbol)} onTicker={onTicker} />
                ))}
              </ul>
            </div>
          )}
          {card.world && (
            <div className="story-part">
              <h4>
                <IconGlobe /> {t("story.world")}
              </h4>
              <p>{card.world}</p>
            </div>
          )}
          <Past past={card.past} />
          {card.watch && (
            <div className="story-part story-watch">
              <h4>
                <IconEye /> {t("story.watch")}
              </h4>
              <p>{card.watch}</p>
            </div>
          )}
          {card.concepts.length > 0 && (
            <div className="story-part">
              <h4>{t("story.concepts")}</h4>
              <div className="story-concepts">
                {card.concepts.map((c) => (
                  <button key={c} className="concept-chip" onClick={() => onConcept(c)} disabled={!conceptSlug(c)}>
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
function MarketLine({ m, quote, onTicker }: { m: StoryCard["markets"][number]; quote?: Quote; onTicker: (s: string) => void }) {
  const { t } = usePrefs();
  const chg = marketChange(m, quote);
  return (
    <li className="story-mkt">
      <button className="story-mkt-name" onClick={() => onTicker(m.symbol)}>
        {symName(t, m.symbol)}
      </button>
      {typeof chg === "number" && Number.isFinite(chg) ? (
        <span className={`chip num ${chg >= 0 ? "up" : "down"}`}>{fmtPct(chg)}</span>
      ) : (
        <span className={`chip ${m.direction}`}>{arrow(m.direction)}</span>
      )}
      {/* An ETF stand-in is never a level: its % with "via <ETF>" (levelLabel's rule). */}
      {quote?.proxy && <span className="via" title={t("strip.via", { etf: quote.proxy })}>{t("strip.viaShort", { etf: quote.proxy })}</span>}
      <span className="story-mkt-text">{m.text}</span>
    </li>
  );
}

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
                <span className="story-outlet">{n.source}</span>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" title={n.titleOrig}>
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
function SoFar({ card }: { card: StoryCard }) {
  const { t, timeAt } = usePrefs();
  const earlier = card.earlier ?? [];
  if (!earlier.length) return null;
  return (
    <div className="story-part">
      <h4>
        <IconHistory /> {t("story.soFar")}
      </h4>
      <ol className="story-sofar">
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
      </ol>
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
    <p className="story-done" role="note">
      <b>{t("story.done")}</b> {t("story.doneCount", { n: cards.length, m: outlets })}{" "}
      {t("story.doneUpdated", { time: timeAt(digest.generatedAt, { date: Date.now() - Date.parse(digest.generatedAt) > 12 * 3600_000 }) })}
      {next ? ` ${t("story.doneNext", { time: timeAt(next) })}` : ""}
    </p>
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

function ConceptSheet({ term, slug, onClose }: { term: string; slug: string; onClose: () => void }) {
  const { t, api, lang } = usePrefs();
  const [state, setState] = useState<{ c?: ConceptView | null; failed?: boolean }>(() => ({ c: cachedConcept(slug, lang) }));
  useEffect(() => {
    let live = true;
    setState({ c: cachedConcept(slug, lang) });
    loadConcept(api, slug, lang).then((c) => live && setState({ c }), () => live && setState({ failed: true }));
    return () => {
      live = false;
    };
  }, [api, slug, lang]);
  const c = state.c;
  return (
    <Sheet title={c?.term ?? term} onClose={onClose}>
      <div className="concept-body" aria-live="polite">
        {state.failed ? (
          <p className="muted">{t("concept.failed")}</p>
        ) : c === undefined ? (
          <p className="muted">{t("concept.loading")}</p>
        ) : c === null ? (
          <p className="muted">{t("concept.missing")}</p>
        ) : (
          <>
            <p className="concept-plain">{c.plain}</p>
            {c.example && (
              <div className="concept-example">
                <b>{t("concept.example")}</b>
                <p>{c.example}</p>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
