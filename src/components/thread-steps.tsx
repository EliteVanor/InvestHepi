/**
 * V_47: "The story so far" on a story's own page, drawn on the server: the steps before this version, oldest first, then this one.
 * Four are open; what lies between the first and the latest waits behind one button, because the beginning and the news matter most.
 */
import type { ReactNode } from "react";
import type { LangCode } from "@/lib/languages";
import { saidDate } from "@/lib/said";
import { storyPath, type LinkSection } from "@/lib/stories/link";
import type { ShownStep } from "@/lib/stories/threads";
import { LocalTime } from "./story-page";

export interface ThreadWords {
  /** {n} */
  more: string;
  expected: string;
  asWritten: string;
}
const LATEST = 2;

export function ThreadSteps({ steps, section, lang, words, here, now, fresh }: {
  steps: ShownStep[];
  section: LinkSection;
  lang: LangCode;
  words: ThreadWords;
  /** The page's own story: its earlier versions have no page to go to. */
  here: string;
  /** The last entry. */
  now?: ReactNode;
  /** Steps at or after this still have their own page; an older one leads to its day. */
  fresh: string;
}) {
  const hidden = steps.length > LATEST + 1 ? steps.slice(1, -LATEST) : [];
  const one = (s: ShownStep, last: boolean) => {
    const day = saidDate(section, Date.parse(s.at));
    const href = s.id === here ? null : s.at >= fresh ? storyPath(section, s.id, lang) : `/day/${day}?lang=${lang}`;
    return (
      <li key={s.at + s.id}>
        <LocalTime at={s.at} lang={lang} />
        <p lang={s.lang}>
          <b>{href ? <a href={href}>{s.title}</a> : s.title}</b> {s.line}
        </p>
        {last && s.watch && (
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
        {one(open[0], open.length === 1)}
        {hidden.length > 0 && (
          <li className="thread-more" lang={lang}>
            <details>
              <summary>{words.more.replace("{n}", String(hidden.length))}</summary>
              <ol className="story-sofar">{hidden.map((s) => one(s, false))}</ol>
            </details>
          </li>
        )}
        {open.slice(1).map((s, i) => one(s, i === open.length - 2))}
        {now}
      </ol>
      {steps.some((s) => s.lang !== lang) && <p className="legal-updated" lang={lang}>{words.asWritten}</p>}
    </>
  );
}
