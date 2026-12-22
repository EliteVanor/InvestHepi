"use client";

/** V_35: "Today in Vietnam": the numbers that move a Vietnamese reader's money, each as a sentence with its date and source. */
import { useEffect, useState, type PointerEvent } from "react";
import { dayLines, dayMissing, type DayChart, type DayLine, type VnDay } from "@/lib/vn-day-lines";
import { IconFlag } from "./Icons";
import { usePrefs } from "./prefs";
import { TermLink, useTermSheet, type OpenTerm } from "./terms";

/** The lines everybody sees; the others wait behind one tap, so the news stays near the top of a phone. */
const FOLDED = new Set(["sectors", "ftse"]);
const AGAIN_MS = 10 * 60_000;

export function DayCard() {
  const { t, lang, api, marketTime } = usePrefs();
  const [day, setDay] = useState<VnDay | "failed" | null>(null);
  const [openTerm, termSheet] = useTermSheet();
  useEffect(() => {
    let live = true;
    const load = () =>
      api<VnDay>("/api/day").then(
        (d) => live && setDay(d),
        () => live && setDay((had) => (had && had !== "failed" ? had : "failed")),
      );
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), AGAIN_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api]);
  if (!day) return <DayWait />;
  const lines = day === "failed" ? [] : dayLines(day, t, lang);
  const missing = day === "failed" ? "" : dayMissing(day, t, lang);
  const folded = lines.filter((l) => FOLDED.has(l.id));
  const numbers = lines.some((l) => l.id !== "ftse");
  return (
    <section className="card day-card" aria-labelledby="day-h">
      <h2 className="card-title" id="day-h">
        <IconFlag /> {t("vd.title")}
      </h2>
      {day === "failed" || !numbers ? (
        <p className="muted">{t("vd.failed")}</p>
      ) : (
        <>
          <p className="day-asof">{t("vd.asof", { time: marketTime(day.at, "Asia/Ho_Chi_Minh") })}</p>
          <div className="day-rows">
            {lines.filter((l) => !FOLDED.has(l.id)).map((l) => (
              <Row key={l.id} line={l} onTerm={openTerm} />
            ))}
          </div>
          {folded.length > 0 && (
            <details className="day-fold">
              <summary>
                <span className="day-open">{folded.map((l) => l.label).join(" · ")}</span>
              </summary>
              <div className="day-rows">
                {folded.map((l) => (
                  <Row key={l.id} line={l} onTerm={openTerm} />
                ))}
              </div>
            </details>
          )}
          {missing && <p className="day-src">{missing}</p>}
        </>
      )}
      {termSheet}
    </section>
  );
}

/** Holds the card's place while its numbers load, so the news below does not jump. */
export function DayWait() {
  return <div className="card day-card day-wait" aria-hidden="true" />;
}

function Row({ line: l, onTerm }: { line: DayLine; onTerm: OpenTerm }) {
  const { t } = usePrefs();
  const src = [l.day, l.source].filter(Boolean).join(" · ");
  return (
    <div className="day-row">
      <div className="day-head">
        <h3>{l.term ? <TermLink id={l.term} onTerm={onTerm}>{l.label}</TermLink> : l.label}</h3>
        {l.value && (
          <p className={`day-value ${l.tone ?? ""}`}>
            {l.value} {l.unit && <small>{l.unit}</small>}
          </p>
        )}
      </div>
      <p className="day-text">{l.text.join(" ")}</p>
      {l.more.length > 0 || l.chart ? (
        <details className="day-more">
          <summary>
            <span className="day-src">{src}</span>
            <span className="day-open">
              {t("vd.more")}
              <span className="sr-only">: {l.label}</span>
            </span>
          </summary>
          {l.more.map((s) => (
            <p className="day-text" key={s}>
              {s}
            </p>
          ))}
          {l.chart && <SmallChart chart={l.chart} />}
        </details>
      ) : (
        <p className="day-src">{src}</p>
      )}
    </div>
  );
}

const W = 320;
const H = 88;

/** 20 days in one picture, with the day under the finger read out below it, and the same numbers as a table. */
function SmallChart({ chart }: { chart: DayChart }) {
  const { t } = usePrefs();
  const { rows, kind } = chart;
  const [at, setAt] = useState(rows.length - 1);
  const vals = rows.flatMap((r) => r.value ?? []);
  const bars = kind === "bars";
  const lo = Math.min(...vals, ...(bars ? [0] : []));
  const hi = Math.max(...vals, ...(bars ? [0] : []));
  const y = (v: number) => 4 + ((hi - v) / (hi - lo || 1)) * (H - 8);
  const step = W / rows.length;
  const x = (i: number) => (i + 0.5) * step;
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(rows.length - 1, Math.floor(((e.clientX - box.left) / box.width) * rows.length))));
  };
  const now = rows[Math.min(at, rows.length - 1)];
  const line = rows.flatMap((r, i) => (r.value == null ? [] : [`${x(i).toFixed(1)},${y(r.value).toFixed(1)}`])).join(" L");
  return (
    <figure className="day-chart">
      <figcaption>{chart.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${chart.title}. ${now.day}: ${now.text}`} onPointerMove={pick} onPointerDown={pick}>
        {now.value != null && <rect className="day-at" x={at * step} y={0} width={step} height={H} />}
        {bars && <line className="day-zero" x1={0} x2={W} y1={y(0)} y2={y(0)} />}
        {bars
          ? rows.map((r, i) =>
              r.value == null ? (
                <rect key={r.date} className="day-gone" x={x(i) - 1.5} y={y(0) - 1.5} width={3} height={3} />
              ) : (
                <rect key={r.date} className={r.value < 0 ? "down" : "up"} x={i * step + 2} width={step - 4} y={Math.min(y(r.value), y(0))} height={Math.max(1, Math.abs(y(r.value) - y(0)))} />
              ),
            )
          : <path className="day-line" d={`M${line}`} />}
      </svg>
      <p className="day-read">
        {now.day}: <b>{now.text}</b>
      </p>
      <details className="day-fold">
        <summary>
          <span className="day-open">{t("vd.last", { n: rows.length })}</span>
        </summary>
        <table className="day-table">
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.date}>
                <th scope="row">{r.day}</th>
                <td className="num">{r.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
