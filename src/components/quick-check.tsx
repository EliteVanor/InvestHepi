"use client";

/**
 * The end of the read: up to 3 questions built from the stories (lib/stories/quiz.ts), and up to 2 words the
 * reader met on an earlier day (lib/terms/review.ts). Without stories an AI explained, only the words are asked.
 */
import { useEffect, useState } from "react";
import { buildQuiz, termQuestions, type QuizQuestion } from "@/lib/stories/quiz";
import type { StoryCard } from "@/lib/stories/types";
import { marketChange } from "@/lib/stories/view";
import { loadTerms } from "@/lib/terms/load";
import type { Quote } from "@/lib/types";
import { onDemand } from "./on-demand";
import { usePrefs } from "./prefs";
import { termsDue } from "./term-review";

const Quiz = onDemand(() => import("./quiz").then((m) => m.Quiz));

export function QuickCheck({ stories = [], seed, quotes = [] }: { stories?: StoryCard[]; seed: string; quotes?: Quote[] }) {
  const { t, lang } = usePrefs();
  const [started, setStarted] = useState(false);
  // Fixed when it appears: a price tick or a re-render must not change a question being answered.
  const [questions] = useState(() => buildQuiz(stories, seed));
  const [words, setWords] = useState<QuizQuestion[]>([]);
  useEffect(() => {
    const due = started ? [] : termsDue();
    if (!due.length) return;
    let live = true;
    loadTerms(lang).then((f) => live && setWords(termQuestions(due, f, seed)), () => {});
    return () => void (live = false);
  }, [lang, seed, started]);
  if (!questions.length && !words.length) return null;
  return (
    <section className="card quiz" aria-labelledby="quiz-h">
      <h2 className="card-title" id="quiz-h">{t("quiz.title")}</h2>
      {started ? (
        <Quiz
          onClose={() => setStarted(false)}
          questions={[...questions, ...words]}
          titles={Object.fromEntries(stories.map((c) => [c.id, c.title]))}
          changeOf={(symbol, snapshot) => marketChange({ changePct: snapshot }, quotes.find((q) => q.symbol === symbol))}
        />
      ) : (
        <div className="quiz-intro">
          <p>
            {questions.length > 0 && t("quiz.intro", { n: questions.length })} {words.length > 0 && t("quiz.terms", { n: words.length })}
          </p>
          <button className="btn-primary" onClick={() => setStarted(true)}>{t("quiz.start")}</button>
        </div>
      )}
    </section>
  );
}
