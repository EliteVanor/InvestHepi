"use client";

/** The one search behind every box with letters in it (search sheet, command box, holdings, /search). V_44: what is typed travels in the body, never in an address. */
import { useEffect, useState } from "react";
import { deviceZone } from "@/lib/zones";
import type { Ask, Found } from "@/lib/find/types";
import type { SearchHit } from "@/lib/search";
import { usePrefs } from "./prefs";

const WAIT_MS = 220;
/**
 * The answer to `body`, 220 ms after the last letter; the answer before stays until the new one is there. `null` until there is something to search.
 * Only the newest question counts: a slow answer to "mic" must not replace the answer to "microsoft".
 */
function useAnswer<A>(body: string, otherwise: () => Promise<A>): { got: A | null; loading: boolean; failed: boolean } {
  const { api } = usePrefs();
  const [s, setS] = useState<{ got: A | null; loading: boolean; failed: boolean }>({ got: null, loading: false, failed: false });
  useEffect(() => {
    if (!body) return setS({ got: null, loading: false, failed: false });
    const stop = new AbortController();
    setS((had) => ({ ...had, loading: true }));
    const done = (got: A | null, failed: boolean) => !stop.signal.aborted && setS({ got, loading: false, failed });
    const id = setTimeout(() => api<A>("/api/search", { method: "POST", body, signal: stop.signal }).then((a) => done(a, false), () => !stop.signal.aborted && otherwise().then((a) => done(a, true), () => done(null, true))), WAIT_MS);
    return () => {
      stop.abort();
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, api]);
  return s;
}

/** Companies only (holdings). */
export function useSearch(q: string): SearchHit[] | null {
  const { lang } = usePrefs();
  const typed = q.trim();
  return useAnswer<{ hits: SearchHit[] }>(typed && JSON.stringify({ q: typed, lang, only: "company" }), async () => ({ hits: [] })).got?.hits ?? null;
}

/** Everything. When the search does not answer, the glossary is searched on the device (`failed`). */
export function useFind(q: string, { least = 1, section, days }: { least?: number } & Pick<Ask, "section" | "days"> = {}): { found: Found | null; loading: boolean; failed: boolean } {
  const { lang } = usePrefs();
  const typed = q.trim();
  const { got, loading, failed } = useAnswer<Found>(typed.length < least ? "" : JSON.stringify({ q: typed, lang, tz: deviceZone(), section, days }), () => import("@/lib/find/offline").then((m) => m.findOffline(typed, lang)));
  return { found: got, loading, failed };
}
