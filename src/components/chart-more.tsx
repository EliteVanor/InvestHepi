"use client";

/** V_43: under every large chart: the line in words, as a table and as tones. The words are made by code (lib/chart-words.ts), never by AI. */
import { inARow } from "@/lib/one-stop";
import { useEffect, useId, useRef, useState } from "react";
import { chartWords, tableAt, tones, type ChartSeries } from "@/lib/chart-words";
import { canPlay, playTones } from "./chart-sound";
import { usePrefs } from "./prefs";

/** The room of the row below while its chart loads: the same buttons in the reader's language, not seen and not told (V_46). */
export function ChartMoreWait() {
  const { t } = usePrefs();
  return (
    <div className="cw" aria-hidden="true" style={{ visibility: "hidden" }}>
      <div className="cw-row">
        {(["cw.words", "cw.table", "cw.play"] as const).map((k) => (
          <span key={k} className="pill-btn">
            {t(k)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ChartMore({ title, series }: { title: string; series: ChartSeries[] }) {
  const { t, lang, ready } = usePrefs();
  const id = useId();
  const [open, setOpen] = useState<"words" | "table" | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [mute, setMute] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const list = series.filter((s) => s.points.length > 1);
  if (!list.length) return null;
  // Never a flash of English while the reader's words are on their way: the same room, empty.
  if (!ready) return <div className="cw cw-row" aria-hidden="true" />;
  const all = Math.min(...list.map((s) => s.points.length));
  const rows = open === "table" ? tableAt(list) : [];
  const play = (i: number) => {
    if (playing === i) return stop.current?.();
    if (!canPlay()) return setMute(true);
    try {
      stop.current = playTones(tones(list[i]), () => setPlaying((p) => (p === i ? null : p)));
      setPlaying(i);
    } catch {
      setMute(true);
    }
  };
  const part = (what: "words" | "table") => (
    <button type="button" className="pill-btn" aria-expanded={open === what} aria-controls={`${id}${what}`} onClick={() => setOpen(open === what ? null : what)}>
      {t(what === "words" ? "cw.words" : "cw.table")}
    </button>
  );
  return (
    <div className="cw" role="group" aria-label={title}>
      <div className="cw-row">
        {part("words")}
        {part("table")}
        {list.map((s, i) => (
          <button type="button" key={s.name ?? i} className={`pill-btn${playing === i ? " active" : ""}`} onClick={() => play(i)} aria-describedby={`${id}how`}>
            {playing === i ? t("cw.stop") : s.name ? t("cw.playOf", { name: s.name }) : t("cw.play")}
          </button>
        ))}
      </div>
      <p id={`${id}how`} className={playing == null && !mute ? "sr-only" : "cw-how"} role={mute ? "status" : undefined}>
        {t(mute ? "cw.mute" : "cw.how")}
      </p>
      <div id={`${id}words`} hidden={open !== "words"} className="cw-words">
        {open === "words" &&
          list.map((s, i) => (
            <p key={s.name ?? i}>
              {s.name && <b>{s.name}: </b>}
              {inARow(chartWords(t, lang, s))}
            </p>
          ))}
      </div>
      <div id={`${id}table`} hidden={open !== "table"} className="cw-table" tabIndex={open === "table" ? 0 : undefined} role="region" aria-label={`${title}: ${t("cw.table")}`}>
        {open === "table" && (
          <table>
            <caption>{rows.length < all ? t("cw.some", { n: rows.length, all }) : t("cw.all", { all })}</caption>
            <thead>
              <tr>
                <th scope="col">{t("cw.when")}</th>
                {list.map((s, i) => (
                  <th scope="col" key={s.name ?? i}>
                    {s.name ?? t("cw.value")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r}>
                  <th scope="row">{list[0].points[r].when}</th>
                  {list.map((s, i) => (
                    <td className="num" key={s.name ?? i}>
                      {s.points[r].text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
