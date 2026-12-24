"use client";

/** V_45: the code for a small frame with today's first headline (/embed), to paste into a blog or a school page. */
import { useEffect, useState } from "react";
import { IconCheck, IconCopy } from "./Icons";

export function EmbedCode({ src, words }: { src: string; words: { title: string; note: string; copy: string; copied: string } }) {
  const [origin, setOrigin] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const code = `<iframe src="${origin}${src}" title="InvestHepi" width="100%" height="220" style="border:0" loading="lazy"></iframe>`;
  return (
    <details className="how embed sp-screen">
      <summary>{words.title}</summary>
      <div className="embed-in">
        <p>{words.note}</p>
        <textarea readOnly rows={4} value={code} aria-label={words.title} spellCheck={false} onFocus={(e) => e.currentTarget.select()} />
        <button
          className="pill-btn"
          onClick={() =>
            navigator.clipboard.writeText(code).then(
              () => {
                setDone(true);
                window.setTimeout(() => setDone(false), 1800);
              },
              () => {},
            )
          }
        >
          {done ? <IconCheck /> : <IconCopy />} {done ? words.copied : words.copy}
        </button>
        <span className="sr-only" role="status">
          {done ? words.copied : ""}
        </span>
      </div>
    </details>
  );
}
