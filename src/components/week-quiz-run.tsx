"use client";

/** V_49: the quiz of a week's words, on a page that has no settings of its own (week-quiz.tsx loads this). */
import { PrefsProvider } from "./prefs";
import { Quiz } from "./quiz";
import type { LangCode } from "@/lib/languages";
import type { QuizQuestion } from "@/lib/stories/quiz";

export function WeekQuizRun({ questions, lang }: { questions: QuizQuestion[]; lang: LangCode }) {
  return (
    <PrefsProvider lang={lang}>
      <Quiz questions={questions} titles={{}} changeOf={() => undefined} onClose={() => {}} />
    </PrefsProvider>
  );
}
