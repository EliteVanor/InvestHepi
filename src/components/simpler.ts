"use client";

/** "Simpler words" on a story card (V_34): asks for the rewrite once, then switches between it and the normal text. */
import { useState } from "react";
import type { StoryCard } from "@/lib/stories/types";
import type { Digest } from "@/lib/types";
import { linkSection } from "@/lib/stories/link";
import { usePrefs } from "./prefs";

const LINE = { wait: "story.simplerWait", on: "story.simplerOn", fail: "story.simplerFail", limit: "story.simplerLimit" } as const;

export function useSimpler(card: StoryCard, digest: Digest) {
  const { t, lang, api } = usePrefs();
  const section = linkSection(digest.section);
  // What the state is about: another language or a newer version of the card starts over.
  const of = `${lang}:${card.explainedAt}`;
  const [text, setText] = useState<{ of: string; what: string; why: string } | null>(null);
  const [state, setState] = useState<{ of: string; at: "off" | keyof typeof LINE }>({ of, at: "off" });
  const at = state.of === of ? state.at : "off";
  const have = text?.of === of ? text : null;
  const toggle = async () => {
    if (at === "wait") return;
    if (at === "on") return setState({ of, at: "off" });
    if (have) return setState({ of, at: "on" });
    setState({ of, at: "wait" });
    const done = (next: "on" | "fail" | "limit") => setState((s) => (s.of === of ? { of, at: next } : s)); // not over a later language's state
    try {
      const got = await api<{ what: string; why: string }>(`/api/simpler?section=${section}&id=${encodeURIComponent(card.id)}&lang=${lang}`, { method: "POST" });
      setText({ of, what: got.what, why: got.why });
      done("on");
    } catch (e) {
      done((e as Error)?.message === "limit" ? "limit" : "fail");
    }
  };
  return {
    /** My Interests cards are one reader's own: a shared, kept rewrite doesn't fit them. */
    offered: !!section,
    on: at === "on" && !!have,
    waiting: at === "wait",
    line: at === "off" ? "" : t(LINE[at]),
    what: at === "on" && have ? have.what : card.what,
    why: at === "on" && have ? have.why : card.why,
    toggle,
  };
}
