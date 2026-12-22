"use client";

/**
 * V_36: "Is this a scam?" (/safe). Eight questions answered on the device: nothing is sent, nothing is kept, and a
 * reload forgets it. It counts warning signs and never says that an offer is safe.
 */
import { useRef, useState } from "react";
import { SIGNS, type Guide, type SignId } from "@/lib/guide/types";
import type { LangCode } from "@/lib/languages";
import { useChosenLang } from "./chosen-lang";
import { IconAlert, IconShare } from "./Icons";
import { sharePicture } from "./share";

export type Answer = "yes" | "no" | "unsure";
export type Answers = Partial<Record<SignId, Answer>>;

/** What to say for these answers: signs as soon as there is one; the rest only when all eight are answered. */
export function verdict(a: Answers): { kind: "open" | "signs" | "find" | "none"; signs: SignId[]; answered: number; unsure: number } {
  const signs = SIGNS.filter((s) => a[s] === "yes");
  const answered = SIGNS.filter((s) => a[s]).length;
  const unsure = SIGNS.filter((s) => a[s] === "unsure").length;
  return { kind: signs.length ? "signs" : answered < SIGNS.length ? "open" : unsure ? "find" : "none", signs, answered, unsure };
}

export function ScamCheck({ words: w, lang }: { words: Guide["safe"]; lang: LangCode }) {
  useChosenLang(lang);
  const [answers, setAnswers] = useState<Answers>({});
  const top = useRef<HTMLOListElement>(null);
  const v = verdict(answers);
  return (
    <>
      <ol className="scam-list" ref={top}>
        {SIGNS.map((s, i) => (
          <li key={s}>
            <fieldset className={answers[s] === "yes" ? "found" : undefined}>
              <legend>
                {i + 1}. {w.signs[s].q}
              </legend>
              <div className="scam-opts">
                {(["yes", "no", "unsure"] as const).map((a) => (
                  <label key={a}>
                    <input type="radio" name={s} value={a} checked={answers[s] === a} onChange={() => setAnswers((had) => ({ ...had, [s]: a }))} />
                    <span>{w[a]}</span>
                  </label>
                ))}
              </div>
              {answers[s] === "yes" && <p className="scam-why">{w.signs[s].why}</p>}
            </fieldset>
          </li>
        ))}
      </ol>
      <section className={`scam-result ${v.kind}`}>
        <div role="status">
          <p className="quiz-step">{w.progress.replace("{n}", String(v.answered))}</p>
          {v.kind === "signs" && (
            <>
              <p className="scam-count">
                <IconAlert /> {v.signs.length === 1 ? w.one : w.many.replace("{n}", String(v.signs.length))}
              </p>
              <p className="scam-line">{w.stop}</p>
            </>
          )}
          {v.kind === "none" && <p className="scam-line">{w.none}</p>}
          {v.kind === "find" && <p className="scam-line">{w.find.replace("{n}", String(v.unsure))}</p>}
        </div>
        {v.kind === "signs" && (
          <>
            <ul className="scam-found">
              {v.signs.map((s) => (
                <li key={s}>{w.signs[s].short}</li>
              ))}
            </ul>
            <h2>{w.todo}</h2>
            <ol>
              {w.steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </>
        )}
        {v.answered > 0 && (
          <button
            className="btn-plain"
            onClick={() => {
              setAnswers({});
              top.current?.scrollIntoView({ block: "center" });
              top.current?.querySelector("input")?.focus({ preventScroll: true });
            }}
          >
            {w.again}
          </button>
        )}
      </section>
    </>
  );
}

export function ScamPicture({ words, lang }: { words: { share: string; failed: string }; lang: LangCode }) {
  const [state, setState] = useState<"" | "busy" | "failed">("");
  return (
    <div className="scam-share sp-screen">
      <button
        className="btn-plain"
        aria-disabled={state === "busy"}
        onClick={async () => {
          if (state === "busy") return;
          setState("busy");
          setState((await sharePicture(`/api/safe/image?lang=${lang}`, `investhepi-safe-${lang}.png`)) === "failed" ? "failed" : "");
        }}
      >
        <IconShare /> {words.share}
      </button>
      <span role="status">{state === "failed" ? words.failed : ""}</span>
    </div>
  );
}
