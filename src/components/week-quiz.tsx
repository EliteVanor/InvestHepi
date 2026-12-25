"use client";

/** V_49: the week's five words as questions. The questions come with the page; the quiz and the settings it needs load on "Start". */
import { useState } from "react";
import { optionalPart } from "./on-demand";
import type { LangCode } from "@/lib/languages";
import type { QuizQuestion } from "@/lib/stories/quiz";

interface RunProps {
  questions: QuizQuestion[];
  lang: LangCode;
  /** Said when the quiz can't be loaded: this page has no toasts. */
  failed: string;
}
const Failed = ({ failed }: RunProps) => <p role="status">{failed}</p>;
const Run = optionalPart<RunProps>(() => import("./week-quiz-run").then((m) => m.WeekQuizRun), undefined, Failed as React.ComponentType);

export function WeekQuiz({ questions, lang, words }: { questions: QuizQuestion[]; lang: LangCode; words: { title: string; intro: string; start: string; failed: string } }) {
  const [started, setStarted] = useState(false);
  return (
    <section className="card quiz sp-screen" aria-labelledby="quiz-h">
      <h2 id="quiz-h">{words.title}</h2>
      {started ? (
        <Run questions={questions} lang={lang} failed={words.failed} />
      ) : (
        <div className="quiz-intro">
          <p>{words.intro}</p>
          <button className="btn-primary" onClick={() => setStarted(true)}>{words.start}</button>
        </div>
      )}
    </section>
  );
}
