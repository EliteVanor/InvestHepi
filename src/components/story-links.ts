"use client";

/** What several parts of the page do with a story: jump to its card, and read a concept card. */
import { SLUG_MAX, storyDomId } from "@/lib/stories/view";
import type { Api } from "./shell/hooks";

/** Scroll to a story card and flash it (prediction rows' "Related stories" links). */
export function focusStory(id: string) {
  const el = document.getElementById(storyDomId(id));
  if (!el) return;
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
}
/** Concepts fetched this page view, per language and slug (they never change once written). */
const conceptCache = new Map<string, ConceptView | null>();
const cacheKey = (slug: string, lang: string) => `${lang}:${slug}`;

/** A concept already read in this language (null: it has no card), or undefined. */
export const cachedConcept = (slug: string, lang: string) => conceptCache.get(cacheKey(slug, lang));

/** One concept card in the reader's language; null when it isn't written yet. Rejects when it can't be read. */
export async function loadConcept(api: Api, slug: string, lang: string): Promise<ConceptView | null> {
  const had = cachedConcept(slug, lang);
  if (had !== undefined) return had;
  const j = await api<{ concepts: ConceptView[] }>(`/api/concepts?slugs=${encodeURIComponent(slug.slice(0, SLUG_MAX))}&lang=${lang}`);
  const c = j.concepts.find((x) => x.slug === slug) ?? null;
  conceptCache.set(cacheKey(slug, lang), c);
  return c;
}
