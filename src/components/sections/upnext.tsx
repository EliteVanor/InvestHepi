"use client";

import { inARow } from "@/lib/one-stop";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { langInfo } from "@/lib/languages";
import type { CalendarEvent, SectionId } from "@/lib/types";
import { IconArrow, IconCalendar, IconEye, IconPlus } from "../Icons";
import { useAccount } from "../account";
import { usePrefs } from "../prefs";
import { calNotes, calTitle, calWhen } from "../calendar-labels";
import { dayIn } from "@/lib/dates";
import { loadOr } from "../on-demand";
import { dateFmt } from "@/lib/intl";

/** Its own file: the first screen is up before anyone reads down here. If it can't be fetched, the calendar shows without it. */
const Closures = dynamic(() => loadOr<{ timeZone: string; today: string }>(() => import("./closures").then((m) => m.Closures), () => null), { ssr: false });

export function UpNext({ events, notes, timeZone = "America/New_York", section }: { events: CalendarEvent[]; notes: string[]; timeZone?: string; section: SectionId }) {
  const { t, lang } = usePrefs();
  // Calendar files are plain links, which carry a sign-in cookie but not an app password: accounts mode only.
  const files = useAccount().mode === "multi" && events.length > 0;
  const ics = (e?: CalendarEvent) => `/api/calendar/ics?${new URLSearchParams({ section, lang, ...(e ? { date: e.date, title: e.title } : {}) })}`;
  // "Today" in the tab's market (Hanoi for Vietnam), not always New York.
  const today = dayIn(timeZone);
  const tomorrow = new Date(new Date(today + "T12:00:00Z").getTime() + 86400_000).toISOString().slice(0, 10);
  const byDay = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of events.slice(0, 24)) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return [...m.entries()];
  }, [events]);
  const fmt = dateFmt(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <section className="card" aria-labelledby="cal-h">
      <h2 className="card-title" id="cal-h">
        <IconCalendar /> {t("cal.title")}
      </h2>
      {/* World spans many exchanges, so no single closing day fits it. */}
      {section !== "world" && <Closures timeZone={timeZone} today={today} />}
      {byDay.length === 0 && <p className="muted">{t("cal.empty")}</p>}
      {byDay.map(([date, evs]) => (
        <div className="cal-day" key={date}>
          <div className={`cal-date ${date === today ? "today" : ""}`}>
            {date === today ? t("cal.today") : date === tomorrow ? t("cal.tomorrow") : fmt.format(new Date(date + "T12:00:00Z"))}
          </div>
          <div role="list">
          {evs.map((e, i) => (
            <div className="cal-ev" role="listitem" key={i}>
              <span className={`bar i${e.importance}`} />
              <span>{calTitle(t, e)}</span>
              <span className="when">{calWhen(t, e.time)}</span>
              {files && (
                <a className="icon-btn cal-add" href={ics(e)} aria-label={`${t("cal.add")}: ${calTitle(t, e)}`} title={t("cal.add")}>
                  <IconPlus />
                </a>
              )}
            </div>
          ))}
          </div>
        </div>
      ))}
      <a className="meta-link cal-all" href={`/today?lang=${lang}`}>
        {t("cal.day")} <IconArrow />
      </a>
      {files && (
        <a className="meta-link cal-all" href={ics()}>
          {t("cal.addAll")}
        </a>
      )}
      {calNotes(t, notes).length > 0 && <div className="note">{inARow(calNotes(t, notes))}</div>}
    </section>
  );
}

export function WatchNext({ items }: { items: string[] }) {
  const { t } = usePrefs();
  if (!items.length) return null;
  return (
    <section className="card" aria-labelledby="watch-h">
      <h2 className="card-title" id="watch-h">
        <IconEye /> {t("watch.title")}
      </h2>
      <ul className="watch">
        {items.map((w, i) => (
          <li key={i}>
            <IconArrow />
            <span>{w}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
