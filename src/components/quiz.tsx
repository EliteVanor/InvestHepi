"use client";

/** The "Quick check" once started: one question at a time, an answer with the reason, then the stories worth another look. */
import { useEffect, useRef, useState } from "react";
import { hideTerm, type QuizQuestion } from "@/lib/stories/quiz";
import type { Direction } from "@/lib/types";
import { IconArrow, IconCheck, IconX } from "./Icons";
import { symName } from "./labels";
import { usePrefs } from "./prefs";
import { fmtPct } from "./primitives";
import { focusStory, loadConcept, type ConceptView } from "./story-links";
import { learnAgain, termAnswered } from "./term-review";

/** Scroll only when needed: the next question may be shorter or longer than the last, and the phone's bars cover both ends (scroll margins in the CSS). */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

const DIRECTIONS: Direction[] = ["up", "down", "flat"];

export interface QuizProps {
  questions: QuizQuestion[];
  titles: Record<string, string>;
  changeOf: (symbol: string, snapshot?: number) => number | undefined;
  /** Back to the Start button: called by `onDemand` when this file can't be loaded. */
  onClose: () => void;
}

export function Quiz({ questions, titles, changeOf }: QuizProps) {
  const { t, api, lang } = usePrefs();
  const [concept, setConcept] = useState<ConceptView | null | undefined>(undefined);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [missed, setMissed] = useState<QuizQuestion[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const row = useRef<HTMLDivElement>(null);

  // The term's explanation is read before the first question; without it that question is left out.
  const slug = questions.find((q) => q.kind === "concept")?.slug;
  useEffect(() => {
    if (!slug) return setConcept(null);
    let live = true;
    loadConcept(api, slug, lang).then((c) => live && setConcept(c), () => live && setConcept(null));
    return () => void (live = false);
  }, [api, slug, lang]);
  useEffect(() => {
    if (concept === undefined) return;
    heading.current?.focus({ preventScroll: true });
    reveal(heading.current);
  }, [at, concept]);
  useEffect(() => {
    if (picked !== null) reveal(row.current);
  }, [picked]);

  if (concept === undefined) return <p className="muted quiz-wait" role="status">{t("concept.loading")}</p>;
  const list = concept ? questions : questions.filter((q) => q.kind !== "concept");
  const q = list[at];

  if (!q)
    return (
      <div>
        <h3 className="quiz-q" ref={heading} tabIndex={-1}>{t("quiz.score", { n: list.length - missed.length, m: list.length })}</h3>
        {missed.length > 0 && (
          <>
            <p className="quiz-note">{t("quiz.again")}</p>
            <ul className="quiz-again">
              {[...new Set(missed.map((m) => (m.kind === "term" ? null : m.cardId)))].map(
                (id) =>
                  id && (
                    <li key={id}>
                      <button className="meta-link" onClick={() => focusStory(id)}>{titles[id]}</button>
                    </li>
                  ),
              )}
              {missed.map(
                (m) =>
                  m.kind === "term" && (
                    <li key={m.id}>
                      <a className="meta-link" href={`/learn/${m.id}?lang=${lang}`}>{m.options[m.answer]}</a>
                    </li>
                  ),
              )}
            </ul>
          </>
        )}
      </div>
    );

  const opts = q.kind === "market" ? DIRECTIONS.map((d) => t(`dir.${d}`)) : q.options;
  const right = q.kind === "market" ? DIRECTIONS.indexOf(q.answer) : q.answer;
  const answered = picked !== null;
  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i !== right) setMissed((m) => [...m, q]);
    // The device remembers which words to bring back, never how the reader did.
    if (q.kind === "term") termAnswered(q.id, i === right);
    else if (q.kind === "concept" && i !== right) learnAgain(q.slug);
  };
  const next = () => {
    setPicked(null);
    setAt((i) => i + 1);
  };
  const today = q.kind === "market" ? changeOf(q.symbol, q.changePct) : undefined;

  return (
    <div>
      <p className="quiz-step num">{at + 1} / {list.length}</p>
      <h3 className="quiz-q" ref={heading} tabIndex={-1}>
        {q.kind === "market" ? t("quiz.market", { name: symName(t, q.symbol) }) : t(q.kind === "why" ? "quiz.why" : "quiz.concept")}
      </h3>
      <blockquote className="quiz-text">{q.kind === "market" ? q.title : q.kind === "why" ? q.why : q.kind === "term" ? hideTerm(q.plain, q.names) : hideTerm(concept!.plain, [concept!.term, opts[right]])}</blockquote>
      <div className={`quiz-opts ${q.kind}`} role="group" aria-label={t("quiz.title")}>
        {opts.map((o, i) => {
          const mark = !answered ? "" : i === right ? " right" : i === picked ? " wrong" : " rest";
          return (
            <button key={o} className={`quiz-opt${mark}`} aria-disabled={answered} aria-pressed={picked === i} onClick={() => pick(i)}>
              <span>{o}</span>
              {mark === " right" ? <IconCheck /> : mark === " wrong" ? <IconX /> : null}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {answered && (
          <div className="quiz-answer">
            <p>
              <b>{picked === right ? t("quiz.right") : t("quiz.wrong", { answer: opts[right] })}</b> {q.kind === "market" && q.text}
              {q.kind === "concept" && concept!.example}
              {q.kind === "term" && q.example}
            </p>
            {typeof today === "number" && Number.isFinite(today) && q.kind === "market" && <p className="quiz-note">{t("quiz.today", { name: symName(t, q.symbol), pct: fmtPct(today) })}</p>}
          </div>
        )}
      </div>
      {answered && (
        <div className="quiz-row" ref={row}>
          <button className="btn-primary" onClick={next}>{t(at + 1 < list.length ? "quiz.next" : "quiz.finish")}</button>
          {q.kind !== "term" && (
            <button className="btn-plain" onClick={() => focusStory(q.cardId)}>
              {t("quiz.read")} <IconArrow />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
