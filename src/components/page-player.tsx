"use client";

/** V_37: the player on pages outside the app (a story's own page, the day on one page). The server passes the list and the words. */
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { T } from "@/lib/i18n/core";
import type { PlayItem } from "@/lib/play-queue";
import { wakeVoice } from "@/lib/speak";
import { storyDomId } from "@/lib/stories/view";
import { IconSpeaker, IconStop } from "./Icons";
import { showPart } from "./story-links";

const PlayerBox = dynamic(() => import("./player-box").then((m) => m.PlayerBox), { ssr: false });

export function PagePlayer({ items, lang, words }: { items: PlayItem[]; lang: string; words: Record<string, string> }) {
  // Until the browser has said whether it can speak, the button is there and not seen: the text below must not move.
  const [can, setCan] = useState<boolean | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => setCan("speechSynthesis" in window), []);
  if (can === false) return null;
  const t: T = (k, p) => (words[k] ?? "").replace(/\{(\w+)\}/g, (_, n: string) => String(p?.[n] ?? ""));
  return (
    <>
      <button
        className="pill-btn listen sp-screen"
        aria-pressed={on}
        style={can ? undefined : { visibility: "hidden" }}
        onClick={() => {
          if (!on) wakeVoice();
          setOn(!on);
        }}
      >
        {on ? <IconStop /> : <IconSpeaker />} {t(on ? "nav.stop" : "nav.listen")}
      </button>
      {on && (
        <PlayerBox
          items={items}
          t={t}
          lang={lang}
          here
          onJump={(id) => {
            const el = document.getElementById(storyDomId(id));
            if (el) showPart(el);
          }}
          onClose={() => setOn(false)}
        />
      )}
    </>
  );
}
