"use client";

/**
 * V_34: the parts of the glossary pages (/learn) that need the browser: the search, and remembering that a word was
 * read (term-review.ts). The words come from the server, so the page reads without scripts too.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { LangCode } from "@/lib/languages";
import { foldSearch } from "@/lib/terms/match";
import { IconSearch } from "./Icons";
import { useChosenLang } from "./chosen-lang";
import { learnAgain } from "./term-review";

export interface LearnWord {
  slug: string;
  name: string;
  plain: string;
  /** The text's language, when it is not the page's. */
  lang?: string;
  /** Folded names and forms, in the page's language and in English. */
  find: string;
}
export interface LearnGroup {
  id: string;
  title: string;
  note?: string;
  words: LearnWord[];
}

/** How well a word fits: 0 the whole name or form, 1 the name starts with it, 2 a form or a later word does, 3 it is somewhere inside, 4 no. */
function fit(find: string, q: string): number {
  if (find.split("|").includes(q)) return 0;
  if (find.startsWith(q)) return 1;
  if (find.includes(` ${q}`) || find.includes(`|${q}`)) return 2;
  return find.includes(q) ? 3 : 4;
}

/** The closest words first; words that fit equally keep the list's order. */
export function searchWords(groups: LearnGroup[], query: string): LearnWord[] {
  const q = foldSearch(query);
  if (!q) return [];
  return groups
    .flatMap((g) => g.words)
    .map((w) => ({ w, at: fit(w.find, q) }))
    .filter((x) => x.at < 4)
    .sort((a, b) => a.at - b.at)
    .map((x) => x.w);
}

export function LearnList({ groups, lang, words }: { groups: LearnGroup[]; lang: LangCode; words: { search: string; none: string; found: string } }) {
  useChosenLang(lang);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // Back from a word: the same search and the same place in the list (the browser restores the scroll itself).
  useEffect(() => {
    const had = new URLSearchParams(window.location.hash.slice(1)).get("q");
    if (had) setQ(had);
  }, []);
  const change = (v: string) => {
    setQ(v);
    window.history.replaceState(window.history.state, "", v.trim() ? `#q=${encodeURIComponent(v.trim())}` : window.location.pathname + window.location.search);
  };
  const late = useDeferredValue(q);
  const hits = useMemo(() => searchWords(groups, late), [groups, late]);
  const on = !!foldSearch(late);
  return (
    <>
      <form
        className="learn-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur(); // the phone's keyboard makes room for the list
        }}
      >
        <IconSearch />
        <input ref={input} type="search" value={q} maxLength={60} onChange={(e) => change(e.target.value)} placeholder={words.search} aria-label={words.search} autoComplete="off" enterKeyHint="search" />
      </form>
      <p className="sr-only" role="status">
        {on ? (hits.length ? words.found.replace("{n}", String(hits.length)) : words.none) : ""}
      </p>
      {on ? (
        hits.length ? (
          <Rows words={hits} lang={lang} />
        ) : (
          <p className="learn-none">{words.none}</p>
        )
      ) : (
        groups.map((g) => (
          <section key={g.id} aria-labelledby={`g-${g.id}`}>
            <h2 id={`g-${g.id}`}>{g.title}</h2>
            {g.note && <p className="legal-updated">{g.note}</p>}
            <Rows words={g.words} lang={lang} />
          </section>
        ))
      )}
    </>
  );
}

function Rows({ words, lang }: { words: LearnWord[]; lang: LangCode }) {
  return (
    <ul className="learn-list">
      {words.map((w) => (
        <li key={w.slug}>
          <a href={`/learn/${w.slug}?lang=${lang}`} lang={w.lang}>
            <b>{w.name}</b>
            <span>{w.plain}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Reading a word's page counts as opening it. */
export function LearnRead({ slug }: { slug: string }) {
  useEffect(() => learnAgain(slug), [slug]);
  return null;
}
