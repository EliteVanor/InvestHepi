"use client";

/** V_35: "Today in Vietnam" and "Today in the US": the numbers that move a reader's own money, each as a sentence with its date and source. */
import { useEffect, useState } from "react";
import { slower } from "@/lib/saver";
import { usLines, usMissing, type UsDay } from "@/lib/us-day-lines";
import { dayLines, dayMissing, type DayLine, type VnDay } from "@/lib/vn-day-lines";
import type { T } from "@/lib/i18n/core";
import type { LangCode } from "@/lib/languages";
import type { DayWords } from "@/lib/play-queue";
import { storyDomId } from "@/lib/stories/view";
import { noAnswer, saveDay, savedDay } from "@/lib/offline";
import { IconFlag } from "./Icons";
import { usePrefs } from "./prefs";
import { SmallChart } from "./small-chart";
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
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), slower(AGAIN_MS));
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
  if (!day) return <DayWait />;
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
export function DayWait() {
  return <div className="card day-card day-wait" aria-hidden="true" />;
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
