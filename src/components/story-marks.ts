"use client";

/** Which story cards are new or updated since this device last read the section (rules in lib/stories/seen.ts). */
import { useLayoutEffect, useState } from "react";
import { isStoriesSeen } from "@/lib/ls-shape";
import { marksFor, remember, type Mark, type StorySeen } from "@/lib/stories/seen";
import { storyDomId } from "@/lib/stories/view";
import type { Digest } from "@/lib/types";
import { lsGet, lsSet } from "./prefs";

const KEY = "ih-stories";
/** A card counts as read after this long in the middle of the screen. */
const READ_MS = 1200;

const load = () => lsGet<Record<string, StorySeen>>(KEY, {}, isStoriesSeen);

/**
 * Marks are worked out when a briefing appears and stay while it is on screen (a mark that vanished
 * while being read would be confusing); reading a card is remembered for the next visit. `on` is false
 * for a past briefing opened from the history.
 */
export function useStoryMarks(digest: Digest, on: boolean): Record<string, Mark> {
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const { section, generatedAt } = digest;
  useLayoutEffect(() => {
    const cards = digest.stories ?? [];
    if (!on || !cards.length) return setMarks({});
    const seen = load()[section];
    setMarks(marksFor(cards, seen));
    const read = (list: typeof cards) => {
      const all = load(); // read again: another tab may have written
      lsSet(KEY, { ...all, [section]: remember(all[section] ?? {}, list, Date.now()) });
    };
    if (!seen) return read(cards); // first visit: this is the starting point
    const timers = new Map<Element, number>();
    const byEl = new Map(cards.flatMap((c) => { const el = document.getElementById(storyDomId(c.id)); return el ? [[el, c] as const] : []; }));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          window.clearTimeout(timers.get(e.target));
          if (e.isIntersecting) timers.set(e.target, window.setTimeout(() => (read([byEl.get(e.target as HTMLElement)!]), io.unobserve(e.target)), READ_MS));
        }
      },
      { rootMargin: "-35% 0px -35% 0px" },
    );
    byEl.forEach((_, el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
    };
    // A translated copy of the same briefing (same generatedAt) keeps its marks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, generatedAt, on]);
  return marks;
}
