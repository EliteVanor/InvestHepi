"use client";

/** V_43: the one company search behind every box with letters in it (search sheet, command box, holdings). */
import { useEffect, useState } from "react";
import type { SearchHit } from "@/lib/search";
import { usePrefs } from "./prefs";

/**
 * What the search found for `q`, 220 ms after the last letter. `null` until there is something to search.
 * Only the newest question counts: a slow answer to "mic" must not replace the answer to "microsoft".
 */
export function useSearch(q: string, { least = 1, withLang = false } = {}): { hits: SearchHit[] | null; loading: boolean } {
  const { api, lang } = usePrefs();
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const query = q.trim();
  const search = query.length < least ? "" : `/api/search?q=${encodeURIComponent(query)}${withLang ? `&lang=${lang}` : ""}`;
  useEffect(() => {
    if (!search) {
      setHits(null);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    const done = (found: SearchHit[]) => {
      if (!live) return;
      setHits(found);
      setLoading(false);
    };
    const id = setTimeout(() => api<{ hits: SearchHit[] }>(search).then((j) => done(j.hits), () => done([])), 220);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [search, api]);
  return { hits, loading };
}
