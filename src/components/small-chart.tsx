"use client";

/** V_35: 20 days in one picture (the day cards, and since V_39 a company's page). */
import { useState, type PointerEvent } from "react";
import type { DayChart } from "@/lib/vn-day-lines";
import { chartLabel } from "@/lib/chart-words";
import { usePrefs } from "./prefs";

const W = 320;
const H = 88;

/** 20 days in one picture, with the day under the finger read out below it, and the same numbers as a table. */
export function SmallChart({ chart }: { chart: DayChart }) {
  const { t, lang } = usePrefs();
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
  const textOf = (v: number) => rows.find((r) => r.value === v)?.text ?? "";
  // The small charts get words and their table, no sound (V_43).
  const told = chartLabel(t, lang, chart.title, [{ step: "day", bars, points: rows.flatMap((r) => (r.value == null ? [] : [{ when: r.day, value: r.value, text: r.text }])) }]);
  const now = rows[Math.min(at, rows.length - 1)];
  const line = rows.flatMap((r, i) => (r.value == null ? [] : [`${x(i).toFixed(1)},${y(r.value).toFixed(1)}`])).join(" L");
  return (
    <figure className="day-chart">
      <figcaption>{chart.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={told} onPointerMove={pick} onPointerDown={pick}>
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
        <span>
          {now.day}: <b>{now.text}</b>
        </span>
        <span className="day-src">
          ↓ {textOf(Math.min(...vals))} ↑ {textOf(Math.max(...vals))}
        </span>
      </p>
      <details className="day-fold">
        <summary>
          <span className="day-open">{t("vd.last", { n: rows.length })}</span>
        </summary>
        <table className="day-table">
          <caption className="sr-only">{chart.title}</caption>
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
