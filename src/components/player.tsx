"use client";

/**
 * V_37: reads the day, or one story, with the device's own voice. It lives outside the tabs, so it goes on when the
 * reader opens another one, and shows the line it is reading. It says so when the device has no voice for a language.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { langInfo } from "@/lib/languages";
import type { Guard } from "@/lib/ls-shape";
import { partsOf, playItems, type PlaySource } from "@/lib/play-queue";
import { canSpeak, sayPart } from "@/lib/speak";
import { storyDomId } from "@/lib/stories/view";
import { IconArrow, IconX } from "./Icons";
import { lsGet, lsSet, usePrefs } from "./prefs";

const SPEEDS = [0.8, 1, 1.2, 1.5];
const TIMERS = [0, 10, 20, 30];
const SPEED_KEY = "ih-speed";
const isSpeed: Guard<number> = (v): v is number => SPEEDS.includes(v as number);
/** A voice that has not started after this long probably will not (voices from the network take a few seconds). */
const LATE_MS = 8000;

/** `here`: the section being read is the one on screen, so its part is outlined. */
export function Player({ what, from, here, onJump, onClose }: { what: string; from: PlaySource; here: boolean; onJump: (id: string) => void; onClose: () => void }) {
  const { t, lang } = usePrefs();
  // The words it started with: a change of language on the way does not change the list.
  const [items] = useState(() => playItems(what, from, t));
  const [voices, setVoices] = useState(0);
  useEffect(() => {
    const on = () => setVoices((n) => n + 1);
    window.speechSynthesis.addEventListener?.("voiceschanged", on);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", on);
  }, []);
  const all = useMemo(() => partsOf(items), [items]);
  // As text: browsers announce the same voices more than once, and an equal answer must not start the line again.
  const muteKey = useMemo(() => [...new Set(all.map((p) => p.lang))].filter((l) => !canSpeak(l)).join(), [all, voices]); // eslint-disable-line react-hooks/exhaustive-deps
  const mute = useMemo(() => muteKey.split(",").filter(Boolean), [muteKey]);
  const parts = useMemo(() => all.filter((p) => !mute.includes(p.lang)), [all, mute]);
  /** The parts of the list that can be read, as items. */
  const list = useMemo(() => [...new Set(parts.map((p) => p.item))], [parts]);

  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [trouble, setTrouble] = useState(false);
  const [speed, setSpeed] = useState(() => lsGet<number>(SPEED_KEY, 1, isSpeed));
  const [minutes, setMinutes] = useState(0);
  const until = useRef(Infinity);
  const now = parts[Math.min(at, parts.length - 1)];
  const done = at >= parts.length && parts.length > 0;

  useEffect(() => {
    if (!playing || done || !parts.length) return;
    const late = window.setTimeout(() => setTrouble(true), LATE_MS);
    const fine = () => {
      window.clearTimeout(late);
      setTrouble(false);
    };
    const part = parts[at];
    const stop = sayPart(part.text, {
      lang: part.lang,
      rate: speed,
      onStart: fine,
      onEnd: () => {
        fine();
        // The timer lets the sentence end.
        if (Date.now() >= until.current || at + 1 >= parts.length) setPlaying(false);
        setAt(at + 1);
      },
      onFail: () => {
        window.clearTimeout(late);
        setTrouble(true);
        setPlaying(false);
      },
    });
    return () => {
      window.clearTimeout(late);
      stop();
    };
  }, [playing, at, speed, parts, done]);

  // Phones stop the voice when the screen goes dark, so it stays on while something is read.
  useEffect(() => {
    if (!playing || !parts.length || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let off = false;
    const get = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then(
        (l) => (off ? void l.release() : (lock = l)),
        () => {},
      );
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      off = true;
      document.removeEventListener("visibilitychange", get);
      void lock?.release().catch(() => {});
    };
  }, [playing, parts.length]);

  const item = now ? items[now.item] : undefined;
  const nth = now ? list.indexOf(now.item) : 0;
  const go = (i: number) => {
    const first = parts.findIndex((p) => p.item === list[i]);
    if (first < 0) return;
    setAt(first);
    setPlaying(true);
  };
  const toggle = () => {
    if (done) return go(0);
    setPlaying((p) => !p);
  };
  const pickTimer = (m: number) => {
    setMinutes(m);
    until.current = m ? Date.now() + m * 60_000 : Infinity;
  };
  const names = mute.map((l) => langInfo(l).native).join(", ");
  const missing = new Set(all.map((p) => p.item)).size - list.length;

  return (
    <section className="player" aria-label={t("play.title")}>
      {here && item && !done && <style>{`${item.id === "hero" ? ".hero" : `#${storyDomId(item.id)}`} { outline: 2px solid var(--accent); outline-offset: 2px; }`}</style>}
      <div className="player-head">
        <b>{item?.title ?? t("play.title")}</b>
        {list.length > 1 && <span className="num">{t("play.at", { i: nth + 1, n: list.length })}</span>}
        <button className="icon-btn" onClick={onClose} aria-label={t("play.close")}>
          <IconX />
        </button>
      </div>
      {!parts.length ? (
        <p className="player-line" role="alert">
          {t("play.noVoice", { lang: names })}
        </p>
      ) : (
        <>
          {trouble ? (
            <p className="player-line" role="alert">
              {t("play.failed")}
            </p>
          ) : done ? (
            <p className="player-line">{t("play.done")}</p>
          ) : (
            <button className="player-line" onClick={() => onJump(item!.id)} title={t("play.jump")} lang={langInfo(now.lang).code}>
              {now.text}
            </button>
          )}
          {missing > 0 && <p className="player-note">{t("play.skipped", { n: missing, lang: names })}</p>}
          <div className="player-row">
            <button className="icon-btn" onClick={() => go(Math.max(0, nth - 1))} disabled={nth === 0 && !done} aria-label={t("play.prev")}>
              <IconArrow className="flip" />
            </button>
            <button className="icon-btn player-go" onClick={toggle} aria-label={t(playing ? "play.pause" : "play.go")}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />}
              </svg>
            </button>
            <button className="icon-btn" onClick={() => go(nth + 1)} disabled={nth + 1 >= list.length} aria-label={t("play.next")}>
              <IconArrow />
            </button>
            <label>
              <span>{t("play.speed")}</span>
              <select
                value={speed}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSpeed(v);
                  lsSet(SPEED_KEY, v);
                }}
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {new Intl.NumberFormat(lang).format(s)}×
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("play.timer")}</span>
              <select value={minutes} onChange={(e) => pickTimer(Number(e.target.value))}>
                {TIMERS.map((m) => (
                  <option key={m} value={m}>
                    {m ? t("play.min", { n: m }) : t("play.timerOff")}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
    </section>
  );
}
