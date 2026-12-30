"use client";

/** The benchmark chart of My Interests, in its own file: only that tab has it, below the stories. */
import { useEffect, useState } from "react";
import { type Quote } from "@/lib/types";
import { IconChart } from "./Icons";
import { LiveChart } from "./LiveChart";
import { usePrefs } from "./prefs";
import { fmtPct, moveTone } from "./primitives";

export function ChartCard({ symbols, quotes, onOpen }: { symbols: string[]; quotes: Quote[]; onOpen: (s: string) => void }) {
  const { t } = usePrefs();
  const [sym, setSym] = useState(symbols[0]);
  useEffect(() => {
    if (!symbols.includes(sym)) setSym(symbols[0]);
  }, [symbols, sym]);
  if (!sym) return null;
  return (
    <section className="card" aria-labelledby="chart-h">
      <h2 className="card-title" id="chart-h">
        <IconChart /> {t("chart.title")}
        <span className="spacer" />
        <button className="pill-btn" style={{ textTransform: "none", letterSpacing: 0 }} onClick={() => onOpen(sym)}>
          {sym} ↗
        </button>
      </h2>
      <div className="sym-chips" role="toolbar">
        {symbols.map((s) => {
          const q = quotes.find((x) => x.symbol === s);
          return (
            <button key={s} className="sym-chip" aria-pressed={s === sym} onClick={() => setSym(s)}>
              {s}
              {q && <small className={moveTone(q.changePct, 1)}>{fmtPct(q.changePct, 1)}</small>}
            </button>
          );
        })}
      </div>
      <LiveChart key={sym} symbol={sym} height={260} />
    </section>
  );
}
