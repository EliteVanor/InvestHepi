"use client";

/** V_43: plays a line as tones (lib/chart-words.ts). One at a time, only after a tap, no file and no library. */
export const PLAY_SECONDS = 5;
let stopNow: (() => void) | null = null;

export const canPlay = () => typeof window !== "undefined" && "AudioContext" in window;

/** Starts; the answer stops it. `done` runs once, however it ends. */
export function playTones(hz: number[], done: () => void): () => void {
  stopNow?.();
  const ctx = new AudioContext();
  const tone = ctx.createOscillator();
  const loud = ctx.createGain();
  tone.type = "triangle";
  tone.connect(loud).connect(ctx.destination);
  const at = ctx.currentTime + 0.05;
  const end = at + PLAY_SECONDS;
  tone.frequency.setValueAtTime(hz[0], ctx.currentTime);
  tone.frequency.setValueCurveAtTime(Float32Array.from(hz), at, PLAY_SECONDS);
  // Soft edges: a tone that starts or stops at once clicks.
  loud.gain.setValueAtTime(0, ctx.currentTime);
  loud.gain.linearRampToValueAtTime(0.2, at + 0.05);
  loud.gain.setValueAtTime(0.2, end - 0.1);
  loud.gain.linearRampToValueAtTime(0, end);
  let over = false;
  const stop = () => {
    if (over) return;
    over = true;
    clearTimeout(late);
    if (stopNow === stop) stopNow = null;
    void ctx.close().catch(() => {});
    done();
  };
  tone.onended = stop;
  // Without a speaker, or when a phone holds the sound back, "ended" never comes: the button must not stay on Stop.
  const late = setTimeout(stop, (PLAY_SECONDS + 0.6) * 1000);
  tone.start();
  tone.stop(end + 0.05);
  // A phone keeps sound off until the page asks inside the tap.
  void ctx.resume().catch(() => {});
  stopNow = stop;
  return stop;
}
