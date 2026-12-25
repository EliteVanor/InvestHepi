"use client";

/**
 * Follow or unfollow a stock in My Interests: the state behind it and the round + / ✓ button, used by
 * the search sheet (sheets/search.tsx) and the stock page. Following a single stock creates a
 * one-ticker interest (its own news search and its own call in the personal briefing).
 */
import { useCallback, useState } from "react";
import type { SearchHit } from "@/lib/search";
import { queryFor } from "@/lib/follow";
import { symLabel } from "@/lib/symbols";
import type { Interest } from "@/lib/types";
import { usePrefs } from "./prefs";
import { useToast } from "./toast";

export const MAX_INTERESTS = 12;

export type FollowState = { kind: "own"; interest: Interest } | { kind: "group"; interest: Interest } | null;

/**
 * Follow / unfollow single stocks. Saves immediately; `onChanged` gets the new list. The personal
 * briefing is refreshed once by the caller (not on every tap) to spare the free AI quota.
 */
export function useFollow(interests: Interest[], readOnly: boolean, onChanged: (list: Interest[]) => void) {
  const { t, api } = usePrefs();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const state = useCallback(
    (symbol: string): FollowState => {
      const own = interests.find((i) => i.tickers.length === 1 && i.tickers[0] === symbol);
      if (own) return { kind: "own", interest: own };
      const group = interests.find((i) => i.tickers.includes(symbol));
      return group ? { kind: "group", interest: group } : null;
    },
    [interests],
  );
  const toggle = useCallback(
    async (hit: Pick<SearchHit, "symbol" | "name" | "region" | "type">) => {
      if (readOnly) {
        window.dispatchEvent(new Event("ih-signin"));
        return;
      }
      // The list is never empty (the server refuses that), so empty means "not read": adding to it would replace the real one.
      if (!interests.length) {
        toast(t("err.record"), "error");
        return;
      }
      const s = state(hit.symbol);
      if (s?.kind === "group") return;
      let next: Interest[];
      if (s?.kind === "own") {
        next = interests.filter((i) => i !== s.interest);
        if (!next.length) return;
      } else {
        if (interests.length >= MAX_INTERESTS) {
          toast(t("search.limit", { n: MAX_INTERESTS }), "error");
          return;
        }
        const id = `s-${hit.symbol.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 40);
        next = [...interests, { id, name: (symLabel(hit.symbol) === hit.symbol.replace(/\.VN$/, "") ? hit.name || hit.symbol : symLabel(hit.symbol)).slice(0, 60), query: queryFor(hit).slice(0, 300), tickers: [hit.symbol] }];
      }
      setBusy(hit.symbol);
      try {
        const j = await api<{ interests: Interest[] }>("/api/interests", { method: "PUT", body: JSON.stringify(next) });
        onChanged(j.interests);
        toast(t(s ? "search.removed" : "search.added"));
      } catch (e) {
        if (!["signin", "401"].includes((e as Error).message)) toast((e as Error).message, "error");
      } finally {
        setBusy(null);
      }
    },
    [api, interests, onChanged, readOnly, state, t, toast],
  );
  return { state, toggle, busy };
}

function FollowGlyph({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {on ? <path d="m6 12.5 4 4 8-9" /> : <path d="M12 5.5v13M5.5 12h13" />}
    </svg>
  );
}

/** The round + / ✓ button, also used on the stock page. */
export function FollowButton({ symbol, name, region, type, follow, label }: { symbol: string; name: string; region?: "vn" | "intl"; type?: string; follow: ReturnType<typeof useFollow>; label?: boolean }) {
  const { t } = usePrefs();
  const s = follow.state(symbol);
  const on = !!s;
  const title = s?.kind === "group" ? t("search.inGroup", { name: s.interest.name }) : on ? t("search.remove") : t("search.add");
  return (
    <button
      className={`follow-btn${on ? " on" : ""}${label ? " labeled" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        void follow.toggle({ symbol, name, region, type });
      }}
      disabled={follow.busy === symbol || s?.kind === "group"}
      aria-pressed={on}
      aria-label={title}
      title={title}
    >
      <FollowGlyph on={on} />
      {label && <span>{s?.kind === "group" ? t("search.inGroup", { name: s.interest.name }) : on ? t("search.following") : t("search.add")}</span>}
    </button>
  );
}
