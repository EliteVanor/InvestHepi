"use client";

/** The full-screen catch-up mode (loaded when opened). */
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MsgKey } from "@/lib/i18n/core";
import { type Action, type CalendarEvent, type Digest, type Direction, type Outlook, type Quote } from "@/lib/types";
import { moverChange } from "@/lib/quote-view";
import { newsItemsOf } from "@/lib/stories/view";
import { IconAlert, IconHistory, IconSparkles, IconX } from "./Icons";
import { usePrefs } from "./prefs";
import { openOverlay } from "./overlay";
import { arrow, fmtPct, Ring } from "./primitives";
import { langInfo } from "@/lib/languages";
import { calTitle, calWhen } from "./calendar-labels";
import { groupName } from "./labels";
import { ScenarioCases } from "./cards";

/** Full-screen, one-idea-per-card walk through the briefing. Tap, swipe or use the arrow keys. */
export function CatchUp({ digest, calls: outlook = [], calendar, quotes = [], onClose, onAsk }: { digest: Digest; calls?: Outlook[]; calendar: CalendarEvent[]; quotes?: Quote[]; onClose: () => void; onAsk: () => void }) {
  const { t, lang } = usePrefs();
  const a = digest.analysis;
  const fmtDay = useMemo(() => new Intl.DateTimeFormat(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }), [lang]);

  const cards = useMemo(() => {
    const list: { key: string; kicker: string; body: ReactNode }[] = [];
    list.push({
      key: "brief",
      kicker: t("brief.title"),
      body: (
        <>
          <span className={`chip mood ${a.mood}`}>{t(`mood.${a.mood}` as MsgKey)}</span>
          <h2 className="cu-title">{a.headline}</h2>
          <ul className="cu-list">
            {a.summary.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </>
      ),
    });
    outlook.forEach((o, i) =>
      list.push({
        key: `call-${i}`,
        kicker: `${t("pred.title")} · ${o.horizon === "today" ? t(o.phase === "mid" ? "pred.mid" : "pred.pre") : t("pred.weekly")}`,
        body: (
          <>
            <div className="cu-call">
              <Ring value={o.confidence} direction={o.direction} size={72} />
              <div>
                <div className="cu-name">{groupName(t, o.interest)}</div>
                <div className="call-sub">
                  {o.ticker} · <span className={o.direction}>{arrow(o.direction)} {t(`dir.${o.direction}` as MsgKey)}</span> · {o.horizon === "today" ? t("calls.today") : t("calls.thisWeek")}
                </div>
              </div>
              <span className={`action ${o.action}`} style={{ fontSize: 16, padding: "7px 16px" }}>{t(`act.${o.action}` as MsgKey)}</span>
            </div>
            <h2 className="cu-title sm">{o.actionTrigger}</h2>
            <p className="cu-text">{o.rationale}</p>
            <p className="cu-text muted">
              <b>{t("calls.risks")}:</b> {o.risks}
            </p>
          </>
        ),
      }),
    );
    if (a.movers?.length)
      list.push({
        key: "movers",
        kicker: t("movers.title"),
        body: (
          <div className="cu-rows">
            {a.movers.map((m) => (
              <div key={m.ticker} className="cu-row">
                <div>
                  <b>{m.ticker}</b>
                  {/* Today's move from the current quote, not the number stored with the briefing. */}
                  <span className={`num ${moverChange(m, quotes) >= 0 ? "up" : "down"}`}>{fmtPct(moverChange(m, quotes))}</span>
                </div>
                <p>{m.why}</p>
              </div>
            ))}
          </div>
        ),
      });
    if (digest.stories?.length)
      digest.stories.forEach((c, i) =>
        list.push({
          key: `story-${c.id}`,
          kicker: `${t("story.heading")} · ${i + 1}/${digest.stories!.length}`,
          body: (
            <>
              <h2 className="cu-title sm">{c.title}</h2>
              <p className="cu-text">{c.what}</p>
              <p className="cu-text muted">
                <b>{t("story.why")}:</b> {c.why}
              </p>
            </>
          ),
        }),
      );
    else a.events.forEach((e, i) =>
      list.push({
        key: `ev-${i}`,
        kicker: `${t("events.title")} · ${i + 1}/${a.events.length}`,
        body: (
          <>
            <h2 className="cu-title sm">{e.title}</h2>
            <p className="cu-text">{e.whyItMatters}</p>
            <div className="impacts">
              {e.impacts.map((im, j) => (
                <span key={j} className={`chip ${im.direction}`}>
                  {arrow(im.direction)} {groupName(t, im.interest)} · {im.confidence}%
                </span>
              ))}
            </div>
            {e.analog && (
              <div className="analog">
                <div className="analog-label">
                  <IconHistory /> {t("events.past")} · {e.analog.date}
                </div>
                {!/^[a-z]+(_[a-z]+)+$/.test(e.analog.event) && <b style={{ fontWeight: 600 }}>{e.analog.event}. </b>}{e.analog.whatHappenedNext}
              </div>
            )}
            <div className="wrong">
              <IconAlert />
              <span>
                <b style={{ fontWeight: 600 }}>{t("events.wrong")}:</b> {e.whatCouldGoWrong}
              </span>
            </div>
          </>
        ),
      }),
    );
    const sc = a.scenarios?.[0];
    if (sc)
      list.push({
        key: "scen",
        kicker: t("scen.title"),
        body: (
          <>
            <h2 className="cu-title sm">{sc.catalyst}</h2>
            <p className="cu-text muted">{sc.when}</p>
            <ScenarioCases cases={sc.cases} />
          </>
        ),
      });
    const cal = calendar.slice(0, 5);
    if (cal.length || a.watchNext.length)
      list.push({
        key: "next",
        kicker: t("cal.title"),
        body: (
          <div className="cu-rows">
            {cal.map((e, i) => (
              <div key={i} className="cu-row">
                <div>
                  <b>{calTitle(t, e)}</b>
                  <span className="muted">{fmtDay.format(new Date(e.date + "T12:00:00Z"))}{e.time ? ` · ${calWhen(t, e.time)}` : ""}</span>
                </div>
              </div>
            ))}
            {!cal.length && a.watchNext.map((w, i) => (
              <div key={i} className="cu-row"><p>{w}</p></div>
            ))}
          </div>
        ),
      });
    list.push({
      key: "done",
      kicker: "",
      body: (
        <div className="cu-done">
          <div className="cu-check">✓</div>
          <h2 className="cu-title">{t("catch.done")}</h2>
          <p className="cu-text muted">{t("catch.doneBody")}</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn-plain" onClick={onAsk}>
              <IconSparkles width={16} height={16} style={{ verticalAlign: -3, marginRight: 6 }} />
              {t("catch.ask")}
            </button>
            <button className="btn-primary" onClick={onClose}>{t("catch.close")}</button>
          </div>
        </div>
      ),
    });
    return list;
  }, [a, outlook, calendar, t, fmtDay, onAsk, onClose]);

  const [i, setI] = useState(0);
  const last = cards.length - 1;
  const next = useCallback(() => setI((x) => Math.min(last, x + 1)), [last]);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Space on a button is that button, not the next card.
      else if (e.key === "ArrowRight" || e.key === "ArrowDown" || (e.key === " " && !(e.target as HTMLElement).closest?.("button, a"))) {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose]);
  // Real visible height + page lock (shared with sheets; see openOverlay).
  useEffect(() => openOverlay(), []);

  const touch = useRef<number | null>(null);
  const card = cards[i];

  return (
    <div className="cu" role="dialog" aria-modal="true" aria-label={t("sc.catchup")}>
      <div className="cu-top">
        <div className="cu-progress" aria-hidden="true">
          {cards.map((c, j) => (
            <i key={c.key} className={j < i ? "done" : j === i ? "now" : ""} />
          ))}
        </div>
        <div className="cu-bar">
          <span className="cu-kicker">{card.kicker}</span>
          <span className="spacer" />
          <span className="cu-count num">{i + 1} / {cards.length}</span>
          <button className="icon-btn" onClick={onClose} aria-label={t("set.close")}>
            <IconX />
          </button>
        </div>
      </div>
      <div
        className="cu-stage"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (dx > 50) prev();
          else if (dx < -50) next();
        }}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button, a")) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX - r.left < r.width * 0.3) prev();
          else next();
        }}
      >
        <article className="cu-card" key={card.key}>
          {card.body}
        </article>
      </div>
      <div className="cu-hint">{t("catch.hint")}</div>
    </div>
  );
}
