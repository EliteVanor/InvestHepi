"use client";

/** V_36: a button that reads a text aloud (lib/speak.ts). Not there when the device has no voice for the language. */
import { useEffect, useRef, useState } from "react";
import { canSpeak, speak } from "@/lib/speak";
import { IconSpeaker, IconStop } from "./Icons";

export function Listen({ text, lang, words }: { text: string; lang: string; words: { listen: string; stop: string } }) {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => {
    const look = () => setCan(canSpeak(lang));
    look();
    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    // Voices arrive late in most browsers. Safari's older versions have no events here.
    synth?.addEventListener?.("voiceschanged", look);
    return () => {
      synth?.removeEventListener?.("voiceschanged", look);
      stop.current?.();
    };
  }, [lang, text]);
  // Another Listen button on the page started: this one's text was cut off.
  useEffect(() => {
    const other = (e: Event) => (e as CustomEvent).detail !== stop && setOn(false);
    window.addEventListener("ih-speaks", other);
    return () => window.removeEventListener("ih-speaks", other);
  }, []);
  if (!can) return null;
  return (
    <button
      className="pill-btn listen sp-screen"
      onClick={() => {
        if (on) {
          stop.current?.();
          return setOn(false);
        }
        window.dispatchEvent(new CustomEvent("ih-speaks", { detail: stop }));
        stop.current = speak(text, lang, () => setOn(false));
        setOn(true);
      }}
    >
      {on ? <IconStop /> : <IconSpeaker />} {on ? words.stop : words.listen}
    </button>
  );
}
