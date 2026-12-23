"use client";

import { useEffect, useState } from "react";
import { DEAD_END } from "@/lib/dead-end-words";
import { isLang, type LangCode } from "@/lib/languages";

/** A page whose script failed: said in the reader's language, with a way on. Next's own screen is one English line. */
export default function Broke({ error, reset }: { error: Error; reset: () => void }) {
  const [lang, setLang] = useState<LangCode>("en");
  useEffect(() => {
    console.error(error);
    let own: unknown = null;
    try {
      own = JSON.parse(localStorage.getItem("ih-lang") ?? "null");
    } catch {}
    const first = navigator.languages.map((l) => l.slice(0, 2)).find(isLang);
    setLang(isLang(own as string) ? (own as LangCode) : ((first as LangCode | undefined) ?? "en"));
    document.documentElement.removeAttribute("data-words");
  }, [error]);
  const w = DEAD_END[lang];
  return (
    <main className="legal story-page" lang={lang}>
      <h1>{w.broke}</h1>
      <p>{w.brokeBody}</p>
      <p>
        <button type="button" className="pill-btn" onClick={reset}>
          {w.again}
        </button>
      </p>
      <p>
        <a href="/">{w.news} ›</a>
      </p>
    </main>
  );
}
