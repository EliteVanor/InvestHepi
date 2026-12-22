"use client";

/** A server page in the language the reader chose in the app, when the link says another (or none). */
import { useEffect } from "react";
import { isStringOrNull, parseShaped } from "@/lib/ls-shape";
import { isLang, type LangCode } from "@/lib/languages";

export function useChosenLang(lang: LangCode) {
  useEffect(() => {
    document.documentElement.lang = lang;
    let chosen: string | null = null;
    try {
      chosen = parseShaped(localStorage.getItem("ih-lang"), null as string | null, isStringOrNull);
    } catch {}
    const here = new URL(window.location.href);
    if (!isLang(chosen) || chosen === lang || here.searchParams.get("lang") === chosen) return;
    here.searchParams.set("lang", chosen);
    window.location.replace(here.toString());
  }, [lang]);
}

/** The hook for a page that is all server otherwise. */
export function ChosenLang({ lang }: { lang: LangCode }) {
  useChosenLang(lang);
  return null;
}
