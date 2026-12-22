"use client";

/** V_37: the player in the app. It lives outside the tabs, so it goes on when the reader opens another one. */
import { useState } from "react";
import { playItems, type PlaySource } from "@/lib/play-queue";
import { PlayerBox } from "./player-box";
import { usePrefs } from "./prefs";

export function Player({ what, from, here, onJump, onClose }: { what: string; from: PlaySource; here: boolean; onJump: (id: string) => void; onClose: () => void }) {
  const { t, lang } = usePrefs();
  // The words it started with: a change of language on the way does not change the list.
  const [items] = useState(() => playItems(what, from, t));
  return <PlayerBox items={items} t={t} lang={lang} here={here} onJump={onJump} onClose={onClose} />;
}
