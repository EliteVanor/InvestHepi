"use client";

/**
 * V_36: the seven lessons of /start. The server writes all the text; this opens the lesson the reader stopped at,
 * asks its question and remembers on this device which lessons were done (`ih-lessons`). No score, no streak.
 */
import { useEffect, useState, type ReactNode } from "react";
import { ANSWERS, LESSONS, type LessonId } from "@/lib/guide/types";
import { isStringArray } from "@/lib/ls-shape";
import type { LangCode } from "@/lib/languages";
import { useChosenLang } from "./chosen-lang";
import { IconCheck } from "./Icons";
import { lsGet, lsSet } from "./prefs";

const KEY = "ih-lessons";
export interface LessonView {
  id: LessonId;
  title: string;
  body: ReactNode;
  q: string;
  options: string[];
  why: string;
}
export interface LessonWords {
  lesson: string;
  read: string;
  check: string;
  right: string;
  wrong: string;
  answer: string;
  next: string;
  later: string;
  end: string;
  today: string;
}

/** The lesson to open: the first one not done, or the first when all are. */
export const lessonToOpen = (done: string[]): LessonId => LESSONS.find((id) => !done.includes(id)) ?? LESSONS[0];

export function Lessons({ lessons, words, lang }: { lessons: LessonView[]; words: LessonWords; lang: LangCode }) {
  useChosenLang(lang);
  const [done, setDone] = useState<string[]>([]);
  const [open, setOpen] = useState<LessonId | null>(LESSONS[0]);
  const at = (hash: string) => LESSONS[Number(/^#lesson-(\d)$/.exec(hash)?.[1]) - 1];
  useEffect(() => {
    const had = lsGet<string[]>(KEY, [], isStringArray);
    setDone(had);
    const go = () => {
      const asked = at(window.location.hash);
      if (asked) setOpen(asked);
      return !!asked;
    };
    if (!go()) setOpen(lessonToOpen(had));
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const finish = (id: LessonId) =>
    setDone(() => {
      const all = [...new Set([...lsGet<string[]>(KEY, [], isStringArray), id])];
      lsSet(KEY, all);
      return all;
    });
  return (
    <div className="lessons">
      {lessons.map((l, i) => (
        <details key={l.id} id={`lesson-${i + 1}`} className="how lesson" open={open === l.id} onToggle={(e) => { const is = e.currentTarget.open; setOpen((o) => (is ? l.id : o === l.id ? null : o)); }}>
          <summary>
            <small>
              {words.lesson.replace("{n}", String(i + 1))}
              {done.includes(l.id) && (
                <span className="lesson-done">
                  <IconCheck /> {words.read}
                </span>
              )}
            </small>
            <h2>{l.title}</h2>
          </summary>
          <div className="lesson-body">
            {l.body}
            <Question lesson={l} words={words} onDone={() => finish(l.id)} next={lessons[i + 1] && { href: `#lesson-${i + 2}`, title: lessons[i + 1].title }} onNext={() => { setOpen(lessons[i + 1].id); window.setTimeout(() => { const el = document.getElementById(`lesson-${i + 2}`); el?.scrollIntoView(); el?.querySelector("summary")?.focus({ preventScroll: true }); }); }} />
          </div>
        </details>
      ))}
    </div>
  );
}

function Question({ lesson, words, onDone, next, onNext }: { lesson: LessonView; words: LessonWords; onDone: () => void; next?: { href: string; title: string }; onNext: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = ANSWERS[lesson.id];
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    onDone();
  };
  const qid = `q-${lesson.id}`;
  return (
    <section className="lesson-check" aria-labelledby={qid}>
      <p className="quiz-step">{words.check}</p>
      <h3 className="quiz-q" id={qid}>
        {lesson.q}
      </h3>
      <div className="quiz-opts why" role="group" aria-labelledby={qid}>
        {lesson.options.map((o, i) => (
          <button key={o} className={`quiz-opt ${picked === null ? "" : i === right ? "right" : i === picked ? "wrong" : "rest"}`} aria-disabled={picked !== null} aria-pressed={picked === i} onClick={() => pick(i)}>
            {o}
            {picked !== null && i === right && <IconCheck />}
          </button>
        ))}
      </div>
      <noscript>
        <p>
          <b>{words.answer}:</b> {lesson.options[right]}. {lesson.why}
        </p>
      </noscript>
      <div className="quiz-answer" role="status">
        {picked !== null && (
          <p>
            <b>{picked === right ? words.right : words.wrong.replace("{answer}", lesson.options[right])}</b> {lesson.why}
          </p>
        )}
      </div>
      {picked !== null &&
        (next ? (
          <>
            <div className="quiz-row">
              <a className="btn-primary" href={next.href} onClick={onNext}>
                {words.next.replace("{title}", next.title)}
              </a>
            </div>
            <p className="quiz-note lesson-later">{words.later}</p>
          </>
        ) : (
          <>
            <p className="quiz-note lesson-later">{words.end}</p>
            <div className="quiz-row">
              <a className="btn-primary" href="/">
                {words.today}
              </a>
            </div>
          </>
        ))}
    </section>
  );
}
