"use client";

/** V_39: share and print a company's page, and a way back to exactly where the reader was. */
import { useEffect, useState } from "react";
import type { LangCode } from "@/lib/languages";
import { IconCheck, IconShare } from "./Icons";
import { useChosenLang } from "./chosen-lang";
import { shareText } from "./share";

export function StockActions({ title, text, url, lang, words }: { title: string; text: string; url: string; lang: LangCode; words: { share: string; copied: string; print: string } }) {
  const [done, setDone] = useState(false);
  useChosenLang(lang);
  useEffect(() => {
    // Opened from our own page: "back" returns to the card the reader came from, not to the top.
    const link = document.querySelector<HTMLAnchorElement>("[data-back]");
    const ours = document.referrer && new URL(document.referrer).origin === window.location.origin;
    if (!link || !ours || window.history.length < 2) return;
    const back = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      window.history.back();
    };
    link.addEventListener("click", back);
    return () => link.removeEventListener("click", back);
  }, []);
  return (
    <div className="sp-actions sp-screen">
      <button
        className="pill-btn"
        onClick={async () => {
          if ((await shareText({ title, text, url: window.location.origin + url })) !== "copied") return;
          setDone(true);
          window.setTimeout(() => setDone(false), 1800);
        }}
      >
        {done ? <IconCheck /> : <IconShare />} {done ? words.copied : words.share}
      </button>
      <button className="pill-btn" onClick={() => window.print()}>
        {words.print}
      </button>
      <span className="sr-only" role="status">
        {done ? words.copied : ""}
      </span>
    </div>
  );
}
