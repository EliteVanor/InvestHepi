"use client";

/** V_35: "Today in Vietnam" and "Today in the US": the numbers that move a reader's own money, each as a sentence with its date and source. */
import { useEffect, useState, type PointerEvent } from "react";
import { usLines, usMissing, type UsDay } from "@/lib/us-day-lines";
import { dayLines, dayMissing, type DayChart, type DayLine, type VnDay } from "@/lib/vn-day-lines";
import type { T } from "@/lib/i18n/core";
import type { LangCode } from "@/lib/languages";
import type { DayWords } from "@/lib/play-queue";
import { storyDomId } from "@/lib/stories/view";
import { noAnswer, saveDay, savedDay } from "@/lib/offline";
import { IconFlag } from "./Icons";
import { usePrefs } from "./prefs";
import { TermLink, useTermSheet, type OpenTerm } from "./terms";

/** The lines everybody sees; the others wait behind one tap, so the news stays near the top of a phone. */
const FOLDED = new Set(["sectors", "ftse", "jobless"]);
type Day = { at: string; missing: unknown[] };
const AGAIN_MS = 10 * 60_000;

const MARKETS = {
  vn: { title: "vd.title", tz: "Asia/Ho_Chi_Minh", view: (d: unknown, t: T, lang: LangCode) => ({ lines: dayLines(d as VnDay, t, lang), missing: dayMissing(d as VnDay, t, lang) }) },
  us: { title: "ud.title", tz: "America/New_York", view: (d: unknown, t: T, lang: LangCode) => ({ lines: usLines(d as UsDay, t, lang), missing: usMissing(d as UsDay, t, lang) }) },
} as const;

/** Phones: this many lines keep their sentence, the rest show label and number and open with a tap (plan review 1). */
const WHOLE = 2;

export function DayCard({ market, short = false, onLines }: { market: keyof typeof MARKETS; short?: boolean; onLines?: (d: DayWords | null) => void }) {
  const { t, lang, api, marketTime, reading } = usePrefs();
  const full = reading === "full";
  const [day, setDay] = useState<Day | "failed" | null>(null);
  const [openTerm, termSheet] = useTermSheet();
  useEffect(() => {
    let live = true;
    const load = () =>
      api<Day>(`/api/day?market=${market}`).then(
        (d) => {
          if (!live) return;
          setDay(d);
          void saveDay(market, d);
        },
        async (e) => {
          // No network: the last numbers this device got, each with its own date.
          const saved = noAnswer(e) ? await savedDay<Day>(market) : null;
          if (live) setDay((had) => (had && had !== "failed" ? had : (saved ?? "failed")));
        },
      );
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), AGAIN_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api, market]);
  // The player reads these lines too.
  useEffect(() => {
    onLines?.(day && day !== "failed" ? { title: t(MARKETS[market].title), lines: MARKETS[market].view(day, t, lang).lines } : null);
    return () => onLines?.(null);
  }, [day, market, t, lang, onLines]);
  if (!day) return <DayWait short={short} />;
  const { title, tz, view } = MARKETS[market];
  const { lines, missing } = day === "failed" ? { lines: [], missing: "" } : view(day, t, lang);
  const folded = lines.filter((l) => FOLDED.has(l.id));
  const numbers = lines.some((l) => l.id !== "ftse");
  return (
    <section className="card day-card" id={storyDomId("day")} data-place="day" aria-labelledby="day-h">
      <h2 className="card-title" id="day-h">
        <IconFlag /> {t(title)}
      </h2>
      {day === "failed" || !numbers ? (
        <p className="muted">{t("vd.failed")}</p>
      ) : (
        <>
          <p className="day-asof">{t("vd.asof", { time: marketTime(day.at, tz) })}</p>
          <div className="day-rows">
            {lines.filter((l) => !FOLDED.has(l.id)).map((l, i) => (
              <Row key={l.id} line={l} onTerm={openTerm} short={short && !full && i >= WHOLE} />
            ))}
          </div>
          {folded.length > 0 && (
            <details className="day-fold" open={full}>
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
export function DayWait({ short = false }: { short?: boolean }) {
  return <div className={`card day-card day-wait${short ? " short" : ""}`} aria-hidden="true" />;
}

function Row({ line: l, onTerm, short = false }: { line: DayLine; onTerm: OpenTerm; short?: boolean }) {
  const { t } = usePrefs();
  const src = [l.day, l.source].filter(Boolean).join(" · ");
  const value = l.value && (
    <p className={`day-value ${l.tone ?? ""}`}>
      {l.value} {l.unit && <small>{l.unit}</small>}
    </p>
  );
  const word = l.term ? <TermLink id={l.term} onTerm={onTerm}>{l.label}</TermLink> : l.label;
  const rest = (
    <>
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
    </>
  );
  if (short)
    return (
      <details className="day-row day-short">
        <summary>
          <h3>{l.label}</h3>
          <span className="day-open">{value}</span>
        </summary>
        {l.term && <p className="day-src">{word}</p>}
        {rest}
      </details>
    );
  return (
    <div className="day-row">
      <div className="day-head">
        <h3>{word}</h3>
        {value}
      </div>
      {rest}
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
  const textOf = (v: number) => rows.find((r) => r.value === v)?.text ?? "";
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
