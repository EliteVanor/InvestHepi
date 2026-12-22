"use client";

/** V_37: the small buttons under a story: listen to it, keep it on this device. */
import { createContext, useContext, type ReactNode } from "react";
import { toSaved } from "@/lib/saved-stories";
import type { Digest } from "@/lib/types";
import { IconBookmark, IconSpeaker, IconStop } from "./Icons";
import { usePrefs } from "./prefs";
import { useSavedStories } from "./saved";
import { useToast } from "./toast";

/** What the player on the page is reading, and how to start or stop it (page.tsx). Null: this browser cannot speak. */
export interface Listening {
  /** "day", a story's id, or null when nothing of this section is being read. */
  on: string | null;
  toggle: (what: string) => void;
}
export const ListeningCtx = createContext<Listening | null>(null);

export function StoryTools({ id, digest, children }: { id: string; digest: Digest; children?: ReactNode }) {
  const { t } = usePrefs();
  const listening = useContext(ListeningCtx);
  const { saved, add, remove } = useSavedStories();
  const toast = useToast();
  const kept = saved.some((s) => s.id === id);
  const reading = listening?.on === id;
  const save = () => {
    if (kept) return void remove(id);
    const s = toSaved(digest, id, new Date());
    if (!s) return;
    if (add(s)) toast(t("save.done"));
    else toast(t("save.failed"), "error");
  };
  const say = t(reading ? "nav.stop" : "play.story");
  return (
    <div className="story-tools">
      {listening && (
        <button className="icon-btn" onClick={() => listening.toggle(id)} aria-label={say} title={say}>
          {reading ? <IconStop /> : <IconSpeaker />}
        </button>
      )}
      <button className="icon-btn" onClick={save} aria-pressed={kept} aria-label={t("save.card")} title={t(kept ? "save.drop" : "save.card")}>
        <IconBookmark filled={kept} />
      </button>
      {children}
    </div>
  );
}
