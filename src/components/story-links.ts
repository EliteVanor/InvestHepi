"use client";

/** What several parts of the page do with a story: jump to its card, and read a concept card. */
import { SLUG_MAX, storyDomId } from "@/lib/stories/view";
import type { Api } from "./shell/hooks";

/** Scroll to a story card and flash it (prediction rows' "Related stories" links). */
export function focusStory(id: string) {
  const el = document.getElementById(storyDomId(id));
  if (el) showPart(el);
}

/** The keys J and K: the next or previous story from the one being read. */
export function stepStory(by: 1 | -1) {
  const all = [...document.querySelectorAll<HTMLElement>("main article.story")];
  const focused = all.indexOf(document.activeElement?.closest<HTMLElement>("article.story") as HTMLElement);
  // Without a focused story: the last one that starts above the reading line (-1 before the first).
  const from = focused >= 0 ? focused : all.filter((e) => e.getBoundingClientRect().top < 120).length - 1;
  const to = all[Math.max(0, from + by)];
  if (to) showPart(to);
}

/** Scroll to a part of the page, flash it and put the focus there. */
export function showPart(el: HTMLElement) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  el.classList.remove("flash");
  void el.offsetWidth; // restart the animation when the same card is picked twice
  el.classList.add("flash");
  window.setTimeout(() => el.classList.remove("flash"), 2200);
  el.focus({ preventScroll: true });
}

export interface ConceptView {
  slug: string;
  term: string;
  plain: string;
  example?: string;
  /** Built-in words only: what to read next, by name in the reader's language. */
  see?: { id: string; name: string }[];
}
/** Concepts fetched this page view, per language and slug (they never change once written). */
const conceptCache = new Map<string, ConceptView | null>();
const cacheKey = (slug: string, lang: string) => `${lang}:${slug}`;

/** A concept already read in this language (null: it has no card), or undefined. */
export const cachedConcept = (slug: string, lang: string) => conceptCache.get(cacheKey(slug, lang));

/**
 * One word in the reader's language: the built-in glossary (lib/terms, no request), else the AI's concept card;
 * null when that isn't written yet. Rejects when it can't be read.
 */
export async function loadConcept(api: Api, slug: string, lang: string): Promise<ConceptView | null> {
  const had = cachedConcept(slug, lang);
  if (had !== undefined) return had;
  const c = (await builtIn(slug, lang)) ?? (await api<{ concepts: ConceptView[] }>(`/api/concepts?slugs=${encodeURIComponent(slug.slice(0, SLUG_MAX))}&lang=${lang}`)).concepts.find((x) => x.slug === slug) ?? null;
  conceptCache.set(cacheKey(slug, lang), c);
  return c;
}

async function builtIn(slug: string, lang: string): Promise<ConceptView | null> {
  const { termForSlug, termMeta } = await import("@/lib/terms/ids");
  const id = termForSlug(slug);
  if (!id) return null;
  const { terms } = await (await import("@/lib/terms/load")).loadTerms(lang);
  const { name, plain, example } = terms[id];
  return { slug: id, term: name, plain, example, see: termMeta(id).see.map((x) => ({ id: x, name: terms[x].name })) };
}
