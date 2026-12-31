"use client";

/**
 * The Predictions card under the briefing: per market, the latest daily calls (labeled "Before market"
 * or "Mid-day" with the time on the market's clock and the reader's) and the weekly calls, each with
 * when it's graded. Links to the track record. Calls come from /api/predictions (predictions.ts).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { SECTION_GROUPS } from "@/lib/config";
import type { MsgKey } from "@/lib/i18n/core";
import { localNow, type SlotMarket } from "@/lib/markets";
import type { PredictionSet, PredRun } from "@/lib/predictions-view";
import { nextPredictionRuns } from "@/lib/timetable";
import type { StoryCard } from "@/lib/stories/types";
import { mainCall } from "@/lib/stories/related";
import { askFirst, ownCallId, type OwnCalls } from "@/lib/own-calls";
import type { Direction, Outlook, SectionId } from "@/lib/types";
import { IconTarget } from "./Icons";
import { groupName, symName } from "./labels";
import { useOwnCalls } from "./own-calls";
import { usePrefs } from "./prefs";
import { Ring, arrow } from "./primitives";
import { Marked, useMarks, useTermSheet, type OpenTerm } from "./terms";
import { dateFmt } from "@/lib/intl";

/** Markets a section's card covers, in order (interest sets: whichever parts exist). */
const SECTION_MARKETS: Record<SectionId, SlotMarket[]> = {
  vn: ["vn"],
  us: ["us"],
  world: ["jp", "cn", "eu", "wus", "oil", "gold"],
  interests: ["ius", "ivn"],
};

const MARKET_NAME: Partial<Record<SlotMarket, MsgKey>> = {
  jp: "grp.japan",
  cn: "grp.china",
  eu: "grp.europe",
  wus: "grp.us",
  oil: "grp.oil",
  gold: "grp.gold",
  ius: "pred.mktUs",
  ivn: "pred.mktVn",
};

const MARKET_TZ_OF: Record<SlotMarket, string> = {
  vn: "Asia/Ho_Chi_Minh", ivn: "Asia/Ho_Chi_Minh", us: "America/New_York", ius: "America/New_York", wus: "America/New_York",
  oil: "America/New_York", gold: "America/New_York", jp: "Asia/Tokyo", cn: "Asia/Hong_Kong", eu: "Europe/London",
};

/** v19: the stories behind a call (decision 11) and a way to jump to one. */
export interface StoryLinks {
  related: (ticker: string) => StoryCard[];
  open: (id: string) => void;
}

export function PredictionsCard({ sets, section, onTicker, onTrack, translating, foldable, stories }: {
  /** undefined: still asking. null: they could not be read, which is not "none yet" (V_51). */
  sets?: PredictionSet[] | null; section: SectionId; onTicker: (s: string) => void; onTrack: () => void; translating?: boolean;
  /** Phones (v19 layout): folded by default to each market's main call (fix-plan item 8). */
  foldable?: boolean;
  stories?: StoryLinks;
}) {
  const { t, marketTime } = usePrefs();
  const [unfolded, setUnfolded] = useState(false);
  const now = Date.now();
  const markets = useMemo(() => {
    const have = new Map((sets ?? []).map((s) => [s.market, s]));
    // My Interests shows only the parts the set has; markets without a run yet say when the first one is.
    return SECTION_MARKETS[section].filter((m) => section !== "interests" || have.has(m)).map((m) => ({ market: m, set: have.get(m) }));
  }, [sets, section]);
  const { own, pick, setOn } = useOwnCalls();
  const [openTerm, termSheet] = useTermSheet();
  if (sets === undefined) return null;
  const mine: Mine = { own, pick, now };
  const multi = markets.length > 1;
  const folded = !!foldable && !unfolded;
  const groups = section === "interests" ? [] : SECTION_GROUPS[section];
  const total = markets.reduce((n, { set }) => n + (set?.daily?.items.length ?? 0) + (set?.weekly?.items.length ?? 0), 0);
  const next = (m: SlotMarket) => nextPredictionRuns(m, now, 1)[0];

  return (
    <section className="card preds" aria-labelledby="pred-h">
      <div className="card-title">
        <h2 id="pred-h">
          <IconTarget /> {t("pred.title")}
        </h2>
        <span className="spacer" />
        <button className="meta-link pred-track" onClick={onTrack}>
          {t("pred.track")} ›
        </button>
      </div>
      {/* No calls to hide yet, or all of them graded: nothing to ask. */}
      {markets.some(({ set }) => set?.daily?.items.some((o) => ownCallId(o) && Date.parse(o.gradesAt ?? "") > now)) && (
        <label className="own-toggle">
          <input type="checkbox" checked={own.on} onChange={(e) => setOn(e.target.checked)} />
          <span>
            {t("own.toggle")}
            {own.on && <small className="muted">{t("own.hint")}</small>}
          </span>
        </label>
      )}
      {translating && <p className="hint pred-note">{t("pred.translating")}</p>}
      {sets === null ? (
        <p className="hint pred-note" role="status">{t("err.record")}</p>
      ) : !markets.length && (
        <p className="hint pred-note">{section === "interests" ? t("pred.noneYetSet", { when: nextLabel(next("ius") ?? next("ivn")) }) : t("pred.none")}</p>
      )}
      <div className={`pred-markets${multi ? " multi" : ""}`}>
      {sets !== null && markets.map(({ market, set }) => {
        const tz = set?.tz ?? MARKET_TZ_OF[market];
        const local = localNow(now, tz);
        const weekend = local.wd === 0 || local.wd === 6;
        const n = next(market);
        return (
          <div className="pred-market" key={market}>
            {/* World's calls already carry their market's name; interest sets show which clock each part runs on. */}
            {multi && section === "interests" && <h3 className="pred-mkt">{t(MARKET_NAME[market] ?? "pred.title")}</h3>}
            {!set ? (
              <p className="hint pred-note">{t("pred.first", { when: nextLabel(n) })}</p>
            ) : (
              <>
                {set.unavailable && (!set.daily || set.unavailable.at > set.daily.at) && <Unavailable u={set.unavailable} tz={tz} />}
                {set.daily && <Run onTerm={openTerm} mine={mine} run={set.daily} tz={tz} today={local.date} onTicker={onTicker} stories={stories} only={folded ? mainCall(set.daily.items, groups) : undefined} />}
                {set.weekly && (!folded || !set.daily) && <Run onTerm={openTerm} run={set.weekly} tz={tz} today={local.date} weekly onTicker={onTicker} stories={stories} only={folded ? mainCall(set.weekly.items, groups) : undefined} />}
                {(weekend || (set.daily && set.daily.date < local.date)) && n && (
                  <p className="hint pred-note">{weekend ? t("pred.weekend", { when: nextLabel(n) }) : t("pred.next", { when: nextLabel(n) })}</p>
                )}
              </>
            )}
          </div>
        );
      })}
      </div>
      {foldable && total > markets.length && (
        <button className="pill-btn pred-fold" aria-expanded={!folded} onClick={() => setUnfolded((u) => !u)}>
          {folded ? t("pred.showAll", { n: total }) : t("pred.showMain")}
        </button>
      )}
      {termSheet}
    </section>
  );

  function nextLabel(n?: { at: number; phase: "pre" | "mid"; tz: string }) {
    if (!n) return "–";
    return `${t(n.phase === "pre" ? "pred.pre" : "pred.mid")} · ${marketTime(n.at, n.tz, { day: true })}`;
  }
}

/** The latest run had no up-to-date price for a benchmark, so no prediction was made: say which and why. */
function Unavailable({ u, tz }: { u: NonNullable<PredictionSet["unavailable"]>; tz: string }) {
  const { t, marketTime, lang } = usePrefs();
  const day = (iso: string) => dateFmt(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
  const why = u.gaps
    .map((g) => (g.kind === "live" ? t("pred.noLive", { sym: symName(t, g.symbol) }) : g.kind === "close" ? t("pred.noClose", { sym: symName(t, g.symbol), day: day(g.date!) }) : t("pred.noPrice", { sym: symName(t, g.symbol) })))
    .join(" · ");
  return (
    <div className="pred-unavail" role="status">
      <span className="chip">{t(u.phase === "pre" ? "pred.pre" : "pred.mid")}</span>
      <span>
        <b>{t("pred.unavailable", { when: marketTime(u.at, tz) })}</b> {why}
      </span>
    </div>
  );
}

function Run({ run, tz, today, weekly, onTicker, stories, only, mine, onTerm }: { onTerm: OpenTerm; mine?: Mine; run: PredRun; tz: string; today: string; weekly?: boolean; onTicker: (s: string) => void; stories?: StoryLinks; only?: Outlook }) {
  const { t, marketTime, lang } = usePrefs();
  const gradesAt = run.items[0]?.gradesAt;
  const past = gradesAt ? new Date(gradesAt).getTime() < Date.now() : false;
  const made = weekly ? t("pred.weekly") : t(run.phase === "pre" ? "pred.pre" : "pred.mid");
  const old = !weekly && run.date < today;
  const dayFmt = dateFmt(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div className={`pred-run${old ? " old" : ""}`}>
      <div className="pred-meta">
        <span className={`chip ${weekly ? "" : "accent"}`}>{made}</span>
        <span>{t("pred.made", { when: marketTime(run.at, tz, { day: weekly || old }) })}</span>
        {gradesAt && <span>{t(past ? "pred.graded" : "pred.gradesAt", { when: marketTime(gradesAt, tz, { day: true }) })}</span>}
        {old && <span className="muted">{t("pred.from", { day: dayFmt.format(new Date(run.date + "T12:00:00Z")) })}</span>}
      </div>
      <div className="pred-list">
        {(only ? [only] : run.items).map((o) => (
          <PredRow key={`${o.ticker}:${o.horizon}`} o={o} onTicker={onTicker} stories={stories} mine={mine} onTerm={onTerm} />
        ))}
      </div>
    </div>
  );
}

/** The reader's own calls (V_33): daily calls only. */
interface Mine {
  own: OwnCalls;
  pick: (id: string, d: Direction) => void;
  now: number;
}
const PICKS: Direction[] = ["up", "flat", "down"];

function PredRow({ o, onTicker, stories, mine, onTerm }: { onTerm: OpenTerm; o: Outlook; onTicker: (s: string) => void; stories?: StoryLinks; mine?: Mine }) {
  const { t, lang } = usePrefs();
  const marks = useMarks([o.actionTrigger, o.rationale, o.risks], lang);
  const row = useRef<HTMLDetailsElement>(null);
  const picked = useRef(false);
  const related = stories?.related(o.ticker) ?? [];
  const id = ownCallId(o);
  const ask = !!mine && askFirst(o, mine.own, mine.now);
  const yours = mine && id ? mine.own.picks[id] : undefined;
  // The buttons are gone after a pick: the keyboard goes on from the call they uncovered.
  useEffect(() => {
    if (!ask && picked.current) {
      picked.current = false;
      row.current?.querySelector("summary")?.focus();
    }
  }, [ask]);
  if (ask)
    return (
      <div className="pred-row own-ask" role="group" aria-label={t("own.ask", { name: symName(t, o.ticker) })}>
        <b>{t("own.ask", { name: symName(t, o.ticker) })}</b>
        <span className="own-picks">
          {PICKS.map((d) => (
            <button
              key={d}
              className="pill-btn"
              onClick={() => {
                picked.current = true;
                mine!.pick(id!, d);
              }}
            >
              <span className={d}>{arrow(d)}</span> {t(`dir.${d}`)}
            </button>
          ))}
        </span>
      </div>
    );
  return (
    <details className="pred-row" ref={row}>
      <summary>
        <Ring value={o.confidence} direction={o.direction} size={38} />
        <span className="pred-name">
          <b>{groupName(t, o.interest)}</b>
          <span className="call-sub">
            {symName(t, o.ticker)} · <span className={o.direction}>{arrow(o.direction)} {t(`dir.${o.direction}`)}</span>
          </span>
          {yours && (
            <span className="call-sub own-you">
              {t("own.you", { dir: "" }).trim()} <span className={yours.d}>{arrow(yours.d)} {t(`dir.${yours.d}`)}</span>
            </span>
          )}
        </span>
        <span className={`action ${o.action}`}>{t(`act.${o.action}`)}</span>
      </summary>
      <div className="pred-body">
        <div className="trigger">
          <Marked text={o.actionTrigger} pieces={marks?.[0]} onTerm={onTerm} />
        </div>
        <div className="muted">
          <Marked text={o.rationale} pieces={marks?.[1]} onTerm={onTerm} />
        </div>
        <div className="muted">
          <b>{t("calls.risks")}:</b> <Marked text={o.risks} pieces={marks?.[2]} onTerm={onTerm} />
        </div>
        <div className="call-record">
          <button className="meta-link" onClick={() => onTicker(o.ticker)}>
            {symName(t, o.ticker)} ›
          </button>
          {o.record && (
            <>
              {" "}
              · {t("calls.record", { hits: o.record.hits, n: o.record.n })}
              {o.aiConfidence != null && o.aiConfidence !== o.confidence && <> · {t("calls.adjusted", { ai: o.aiConfidence })}</>}
            </>
          )}
        </div>
        {related.length > 0 && (
          <div className="pred-related">
            <b>{t("story.related")}:</b>
            {related.map((c) => (
              <button key={c.id} className="meta-link" onClick={() => stories!.open(c.id)}>
                {c.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
