/**
 * V_47: "The story so far", on a story's own page and on a company's: the steps before this version, oldest first, then this one.
 * Up to four are all open; of a longer story, what lies between the first and the latest waits behind one button, because the beginning and the news matter most.
 */
import type { ReactNode } from "react";
import type { LangCode } from "@/lib/languages";
import type { ShownStep } from "@/lib/stories/threads";
import { LocalTime } from "./story-page";

export interface ThreadWords {
  /** {n} */
  more: string;
  expected: string;
  asWritten: string;
  joined: string;
}
const LATEST = 2;

export function ThreadSteps({ steps, lang, words, here, now }: {
  steps: ShownStep[];
  lang: LangCode;
  words: ThreadWords;
  /** The page's own story: its earlier versions have no page to go to. */
  here?: string;
  /** The last entry. */
  now?: ReactNode;
}) {
  const hidden = steps.length > LATEST + 2 ? steps.slice(1, -LATEST) : [];
  // What we said to watch stands next to what happened then: on the step before the last entry.
  const said = steps[steps.length - (now ? 1 : 2)];
  const one = (s: ShownStep) => {
    const href = s.id === here ? null : s.href;
    return (
      <li key={s.at + s.id}>
        <LocalTime at={s.at} lang={lang} />
        <p lang={s.lang}>
          <b>{href ? <a href={href}>{s.title}</a> : s.title}</b> {s.line}
        </p>
        {s === said && s.watch && (
          <p className="thread-expected">
            <span lang={lang}>{words.expected}</span> <span lang={s.lang}>{s.watch}</span>
          </p>
        )}
      </li>
    );
  };
  const open = hidden.length ? [steps[0], ...steps.slice(-LATEST)] : steps;
  return (
    <>
      <ol className="story-sofar">
        {one(open[0])}
        {hidden.length > 0 && (
          <li className="thread-more" lang={lang}>
            <details>
              <summary>{words.more.replace("{n}", String(hidden.length))}</summary>
              <ol className="story-sofar">{hidden.map(one)}</ol>
            </details>
          </li>
        )}
        {open.slice(1).map(one)}
        {now}
      </ol>
      <p className="legal-updated" lang={lang}>
        {words.joined} {steps.some((s) => s.lang !== lang) && words.asWritten}
      </p>
    </>
  );
}
