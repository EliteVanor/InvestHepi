"use client";

/**
 * V_34: glossary words in the app's texts. `useFinder` fetches the words once the page is quiet (nothing of it is in
 * the first load), `Marked` draws a text with its words as links, and `useTermSheet` opens one in a sheet. A word is
 * a real link to its page (`/learn/<id>`), so it also works in a new tab.
 */
import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import type { TermId } from "@/lib/terms/ids";
import type { Finder, Piece } from "@/lib/terms/match";
import { onDemand } from "./on-demand";
import { usePrefs } from "./prefs";

const loadSheet = () => import("./term-sheet").then((m) => m.TermSheet);
const TermSheet = onDemand(loadSheet);

/** After the page's own work: when the browser is idle, or 2.5 s later at most. */
function whenQuiet(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 2500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 1500);
  return () => window.clearTimeout(id);
}

/** Finds the words of texts written in `langs`; null until its file is here (and for good when it can't be loaded). */
export function useFinders(langs: string[]): { finders: Finder[]; mark: typeof import("@/lib/terms/match").markTerms } | null {
  const [got, setGot] = useState<{ key: string; finders: Finder[]; mark: typeof import("@/lib/terms/match").markTerms } | null>(null);
  const key = [...new Set(langs)].join(",");
  useEffect(() => {
    let live = true;
    const stop = whenQuiet(() => {
      Promise.all([import("@/lib/terms/load"), import("@/lib/terms/match")])
        .then(async ([l, m]) => ({ key, finders: await Promise.all(key.split(",").map((x) => l.loadFinder(x))), mark: m.markTerms }))
        .then((x) => {
          if (!live) return;
          setGot(x);
          void loadSheet().catch(() => {}); // so the first tap opens at once
        })
        .catch(() => {});
    });
    return () => {
      live = false;
      stop();
    };
  }, [key]);
  return got?.key === key ? got : null;
}

/** The pieces of a card's texts, in reading order: each word is marked at its first use in the card. */
export function useMarks(texts: (string | undefined)[], lang: string): Piece[][] | null {
  const f = useFinders([lang]);
  const key = texts.join("\u0000");
  return useMemo(() => {
    if (!f) return null;
    const seen = new Set<TermId>();
    return key.split("\u0000").map((s) => f.mark(s, f.finders[0], seen));
  }, [f, key]);
}

export type OpenTerm = (id: string, name: string) => void;

/** One text. Plain until the words are here; a word looks the same size, so nothing moves. */
export function Marked({ text, pieces, onTerm }: { text: string; pieces?: Piece[]; onTerm: OpenTerm }) {
  if (!pieces?.some((p) => p.id)) return <>{text}</>;
  return <>{pieces.map((p, i) => (p.id ? <TermLink key={i} id={p.id} onTerm={onTerm}>{p.text}</TermLink> : p.text))}</>;
}

/** The pieces between two places of their text. A word that crosses the end stays with the part it starts in. */
export function cutPieces(pieces: Piece[] | undefined, from: number, length: number): Piece[] | undefined {
  let at = 0;
  return pieces?.flatMap((p) => {
    const start = at;
    at += p.text.length;
    const text = p.id ? (start >= from && start < from + length ? p.text : "") : p.text.slice(Math.max(0, from - start), Math.max(0, from + length - start));
    return text ? [{ ...p, text }] : [];
  });
}

export function TermLink({ id, children, onTerm, className = "term" }: { id: TermId; children: string; onTerm: OpenTerm; className?: string }) {
  const { lang } = usePrefs();
  const open = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // a new tab or window is the reader's choice
    e.preventDefault();
    onTerm(id, children);
  };
  return (
    <a className={className} href={`/learn/${id}?lang=${lang}`} onClick={open} aria-haspopup="dialog">
      {children}
    </a>
  );
}

/** Opens a word (a built-in id or an AI concept's slug) in a sheet: `[open, sheet]`, with `sheet` drawn by the caller. */
export function useTermSheet(): [OpenTerm, ReactNode] {
  const [at, setAt] = useState<{ slug: string; name: string } | null>(null);
  const open = useCallback<OpenTerm>((slug, name) => setAt({ slug, name }), []);
  const close = useCallback(() => setAt(null), []);
  return [open, at ? <TermSheet key={at.slug} slug={at.slug} name={at.name} onClose={close} /> : null];
}
