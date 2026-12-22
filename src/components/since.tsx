"use client";

/** "Since you were last here" on My Interests: what changed on this device since the previous visit. */
import { useEffect, useMemo, useRef, useState } from "react";
import { type MsgKey, relTime } from "@/lib/i18n/core";
import { isVisitSnapshot } from "@/lib/ls-shape";
import { newsItemsOf } from "@/lib/stories/view";
import type { Action, Digest, Direction, Outlook, Quote } from "@/lib/types";
import { IconHistory, IconX } from "./Icons";
import { lsGet, lsSet } from "./ls";
import { usePrefs } from "./prefs";
import { fmtPct } from "./primitives";

interface Snapshot {
  at: string;
  digestAt: string;
  calls: Record<string, { action: Action; direction: Direction; confidence: number }>;
  prices: Record<string, number>;
  /** The ETF behind each price when it was a stand-in ("" for a real level): moves compare like with like. */
  bases?: Record<string, string>;
  events: string[];
}

const LAST_KEY = "ih-last";

const MIN_GAP_MS = 30 * 60_000;

function snapshot(d: Digest, quotes: Quote[], outlook: Outlook[]): Snapshot {
  return {
    at: new Date().toISOString(),
    digestAt: d.generatedAt,
    calls: Object.fromEntries(outlook.filter((o) => o.horizon === "today").map((o) => [o.ticker, { action: o.action, direction: o.direction, confidence: o.confidence }])),
    prices: Object.fromEntries(quotes.map((q) => [q.symbol, q.price])),
    bases: Object.fromEntries(quotes.map((q) => [q.symbol, q.proxy ?? ""])),
    events: newsItemsOf(d).map((e) => e.title),
  };
}

/** What changed on this device since the previous visit: flipped calls, price moves, new key events. */
export function SinceLastVisit({ digest, calls: outlook = [], quotes, newCount, onTicker }: { digest: Digest; calls?: Outlook[]; quotes: Quote[]; newCount: number; onTicker: (s: string) => void }) {
  const { t, lang } = usePrefs();
  const [prev, setPrev] = useState<Snapshot | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const latest = useRef({ digest, quotes, outlook });
  latest.current = { digest, quotes, outlook };
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    const p = lsGet<Snapshot | null>(LAST_KEY, null, isVisitSnapshot as (v: unknown) => v is Snapshot | null);
    if (p && Date.now() - new Date(p.at).getTime() > MIN_GAP_MS) setPrev(p);
    // Record this visit once the page has been on screen for a moment.
    const id = setTimeout(() => lsSet(LAST_KEY, snapshot(latest.current.digest, latest.current.quotes, latest.current.outlook)), 6000);
    return () => clearTimeout(id);
  }, []);

  const diff = useMemo(() => {
    if (!prev) return null;
    const calls = outlook
      .filter((o) => o.horizon === "today")
      .map((o) => ({ o, p: prev.calls[o.ticker] }))
      .filter(({ o, p }) => p && (p.action !== o.action || p.direction !== o.direction));
    // An index level and its ETF's price are different series: no move across a basis change.
    const moves = quotes
      .filter((q) => (prev.bases?.[q.symbol] ?? "") === (q.proxy ?? ""))
      .map((q) => ({ symbol: q.symbol, pct: prev.prices[q.symbol] ? ((q.price - prev.prices[q.symbol]) / prev.prices[q.symbol]) * 100 : 0 }))
      .filter((m) => Math.abs(m.pct) >= 1)
      .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
      .slice(0, 4);
    const events = digest.generatedAt !== prev.digestAt ? newsItemsOf(digest).filter((e) => !prev.events.includes(e.title)).slice(0, 3) : [];
    return { calls, moves, events };
  }, [prev, digest, quotes, outlook]);

  if (!prev || !diff || dismissed) return null;
  if (!diff.calls.length && !diff.moves.length && !diff.events.length && !newCount) return null;

  return (
    <section className="card since" aria-labelledby="since-h">
      <h2 className="card-title" id="since-h">
        <IconHistory /> {t("since.title")}
        <span className="since-when">· {relTime(prev.at, lang)}</span>
        <span className="spacer" />
        <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setDismissed(true)} aria-label={t("since.dismiss")}>
          <IconX />
        </button>
      </h2>
      <div className="since-grid">
        {diff.calls.length > 0 && (
          <div>
            <div className="since-label">{t("since.calls")}</div>
            {diff.calls.map(({ o, p }) => (
              <button key={o.ticker} className="since-row" onClick={() => onTicker(o.ticker)}>
                <b>{o.ticker}</b>
                <span className={`action ${p!.action}`} style={{ marginLeft: 0, opacity: 0.6 }}>{t(`act.${p!.action}` as MsgKey)}</span>
                <span aria-hidden="true">→</span>
                <span className={`action ${o.action}`} style={{ marginLeft: 0 }}>{t(`act.${o.action}` as MsgKey)}</span>
              </button>
            ))}
          </div>
        )}
        {diff.moves.length > 0 && (
          <div>
            <div className="since-label">{t("since.moves")}</div>
            <div className="since-chips">
              {diff.moves.map((m) => (
                <button key={m.symbol} className={`chip ${m.pct >= 0 ? "up" : "down"}`} onClick={() => onTicker(m.symbol)}>
                  {m.symbol} <span className="num">{fmtPct(m.pct, 1)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {diff.events.length > 0 && (
          <div>
            <div className="since-label">{t("since.events")}</div>
            {diff.events.map((e) => (
              <div key={e.title} className="since-event">{e.title}</div>
            ))}
          </div>
        )}
      </div>
      {newCount > 0 && (
        <a className="since-more" href="#headlines">
          {t("since.headlines", { n: newCount })} ↓
        </a>
      )}
    </section>
  );
}
