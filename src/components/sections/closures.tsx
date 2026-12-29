"use client";

import { nextBreaks, nextEarlyClose, type MarketBreak } from "@/lib/market-breaks";
import type { MsgKey } from "@/lib/i18n/core";
import { langInfo } from "@/lib/languages";
import { addDays } from "@/lib/markets";
import { usePrefs } from "../prefs";
import { oneStop } from "@/lib/one-stop";
import { dateFmt } from "@/lib/intl";

/** Days the tab's exchange is closed or closes early (V_34): a holiday soon, or a long break like Tết up to two months ahead. */
export function Closures({ timeZone, today, nextOnly = false }: { timeZone: string; today: string; nextOnly?: boolean }) {
  const { t, lang } = usePrefs();
  const all = nextBreaks(timeZone, today);
  const soonest = nextEarlyClose(timeZone, today);
  // `nextOnly`: just the nearest of them, from a week ahead (the home block has a calendar file for the rest).
  const earlyFirst = !!soonest && (!all.length || soonest.date < all[0].from);
  const week = addDays(today, 7);
  const early = nextOnly && (!earlyFirst || soonest!.date > week) ? null : soonest;
  const off = nextOnly ? (earlyFirst ? [] : all.slice(0, 1).filter((b) => b.from <= week)) : all;
  if (!off.length && !early) return null;
  const day = (d: string) => dateFmt(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  // Short dates end in a full stop in some languages ("Jan."), and so does the sentence.
  const say = (key: MsgKey, vars?: Record<string, string>) => oneStop(t(key, vars));
  // Vietnam's one break this long is the lunar new year.
  const tet = (b: MarketBreak) => timeZone === "Asia/Ho_Chi_Minh" && Date.parse(b.to) - Date.parse(b.from) >= 4 * 86_400_000;
  return (
    <div className="cal-closed">
      {early && <p>{say("cal.early", { date: day(early.date), time: early.at })}</p>}
      {off.map((b) => (
        <p key={b.from}>
          {say(tet(b) ? "cal.tet" : b.from === b.to ? "cal.closedDay" : "cal.closedDays", { from: day(b.from), to: day(b.to) })} {say("cal.reopens", { open: day(b.opens) })} {b.provisional && say("cal.expected")}
        </p>
      ))}
    </div>
  );
}
