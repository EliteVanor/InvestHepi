/** Reading a text aloud with the device's own voice (browser only). Nothing is sent by us; some devices use their maker's online voices. */
import { langInfo } from "./languages";

const MAX = 180;

/**
 * Sentences of one line, joined up to MAX letters (a new line is a new part, so a heading gets its pause): some browsers stop in the middle of a long text, and never say so.
 * No lookbehind (older Safari cannot read it). Pure, so a test can check that nothing is lost.
 */
export function speechParts(text: string): string[] {
  const out: string[] = [];
  for (const line of text.replace(/•/g, "").split("\n")) {
    let part = "";
    for (const s of line.replace(/([.!?])\s+|([。！？])/g, "$1$2\n").split("\n").map((x) => x.trim()).filter(Boolean)) {
      if (part && part.length + s.length >= MAX) {
        out.push(part);
        part = s;
      } else part = part ? `${part} ${s}` : s;
    }
    if (part) out.push(part);
  }
  return out;
}

/** false only when the device lists its voices and none speaks this language (an empty list can mean "not loaded yet"). */
export function canSpeak(lang: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  return !voices.length || voices.some((v) => v.lang.toLowerCase().startsWith(langInfo(lang).code));
}

/** Reads `text`; returns a function that stops it. `onEnd` runs once, at the end or on an error, not after a stop. */
export function speak(text: string, lang: string, onEnd: () => void): () => void {
  const synth = window.speechSynthesis;
  const info = langInfo(lang);
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(info.code));
  const parts = speechParts(text);
  let over = !parts.length;
  const end = () => {
    if (over) return;
    over = true;
    onEnd();
  };
  synth.cancel();
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = info.speech;
    if (voice) u.voice = voice;
    if (i === parts.length - 1) u.onend = end;
    u.onerror = end;
    synth.speak(u);
  });
  if (!parts.length) onEnd();
  return () => {
    if (over) return;
    over = true;
    synth.cancel();
  };
}
