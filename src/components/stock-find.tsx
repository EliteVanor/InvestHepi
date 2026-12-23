"use client";

/** A symbol typed by hand opens its page. `beside`: next to the company already open. */
import { useState } from "react";
import type { LangCode } from "@/lib/languages";
import { stockPath } from "@/lib/stock/path";

export function StockFind({ lang, label, go, beside }: { lang: LangCode; label: string; go: string; beside?: string }) {
  const [v, setV] = useState("");
  return (
    <form
      className="sp-pair sp-screen"
      onSubmit={(e) => {
        e.preventDefault();
        const s = v.trim().toUpperCase();
        if (s) window.location.assign(beside ? `${stockPath(beside, lang)}&with=${encodeURIComponent(s)}` : stockPath(s, lang));
      }}
    >
      <label>
        <span>{label}</span>
        <input value={v} onChange={(e) => setV(e.target.value)} maxLength={12} autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
      </label>
      <button disabled={!v.trim()}>{go}</button>
    </form>
  );
}
