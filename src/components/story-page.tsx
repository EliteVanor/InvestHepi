"use client";

/**
 * The parts of a story's own page (/s/<section>/<id>) that need the browser: times on the reader's clock, share,
 * copy and print, and the terms (one tap each). It has no PrefsProvider: the server passes the words, so the page
 * stays light. A reader who chose a language in the app gets the page in it.
 */
import { useEffect, useRef, useState } from "react";
import { isStringOrNull, parseShaped } from "@/lib/ls-shape";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { conceptSlug } from "@/lib/stories/view";
import { IconCheck, IconCopy, IconShare } from "./Icons";
import { shareText } from "./share";
import { cachedConcept, loadConcept, type ConceptView } from "./story-links";

/** "Dec 21, 2:40 PM": UTC in the server's HTML, the reader's own clock once the page runs. `text`: a sentence with {time}. */
export function LocalTime({ at, lang, text }: { at: string; lang: LangCode; text?: string }) {
  const [local, setLocal] = useState(false);
  useEffect(() => setLocal(true), []);
  const s = new Intl.DateTimeFormat(langInfo(lang).locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", ...(local ? {} : { timeZone: "UTC" }) }).format(new Date(at)) + (local ? "" : " UTC");
  return <time dateTime={at}>{text ? text.replace("{time}", s) : s}</time>;
}

export function StoryActions({ title, text, full, url, lang, words }: { title: string; text: string; full: string; url: string; lang: LangCode; words: { share: string; copy: string; print: string; copied: string } }) {
  const [done, setDone] = useState<"share" | "copy" | null>(null);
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
  const flash = (what: "share" | "copy") => {
    setDone(what);
    window.setTimeout(() => setDone(null), 1800);
  };
  return (
    <div className="sp-actions sp-screen">
      <button className="pill-btn" onClick={async () => (await shareText({ title, text, url: window.location.origin + url })) === "copied" && flash("share")}>
        {done === "share" ? <IconCheck /> : <IconShare />} {done === "share" ? words.copied : words.share}
      </button>
      <button
        className="pill-btn"
        onClick={() =>
          navigator.clipboard.writeText(`${full}\n${window.location.origin}${url}`).then(
            () => flash("copy"),
            () => {},
          )
        }
      >
        {done === "copy" ? <IconCheck /> : <IconCopy />} {done === "copy" ? words.copied : words.copy}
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

const getJSON = async <R,>(path: string): Promise<R> => {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<R>;
};

/** The story's terms: a tap reads the term's card (the same cards the app's sheet shows). */
export function StoryTerms({ concepts, lang, words }: { concepts: string[]; lang: LangCode; words: { loading: string; missing: string; failed: string } }) {
  const [open, setOpen] = useState<string | null>(null);
  const [state, setState] = useState<{ c?: ConceptView | null; failed?: boolean }>({});
  const latest = useRef<string | null>(null); // a slow answer for a term no longer open is dropped
  const show = (term: string) => {
    latest.current = open === term ? null : term;
    setOpen(latest.current);
    if (!latest.current) return;
    const slug = conceptSlug(term);
    setState({ c: cachedConcept(slug, lang) });
    loadConcept(getJSON, slug, lang).then(
      (c) => latest.current === term && setState({ c }),
      () => latest.current === term && setState({ failed: true }),
    );
  };
  return (
    <>
      <div className="story-concepts">
        {concepts.map((c) => (
          <button key={c} className="concept-chip" aria-expanded={open === c} aria-controls="sp-term" onClick={() => show(c)} disabled={!conceptSlug(c)}>
            {c}
          </button>
        ))}
      </div>
      <div id="sp-term" aria-live="polite">
        {open && (
          <div className="sp-term">
            <b>{state.c?.term ?? open}</b>
            <p>{state.failed ? words.failed : state.c === undefined ? words.loading : state.c === null ? words.missing : state.c.plain}</p>
            {!!state.c?.example && <p className="muted">{state.c.example}</p>}
          </div>
        )}
      </div>
    </>
  );
}
