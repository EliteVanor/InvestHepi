/**
 * V_35: how FTSE Russell adds Vietnam to its emerging-market indexes: four steps, each after the close of the third
 * Friday (the index changes on the Monday). Shares of the full weight and months: CafeF, Apr 8 and Aug 26 2026. Days:
 * the government news site gives the Fridays (Mar 19, Jun 18, Sep 17 2027) and a law firm's note the Mondays after
 * them; both were read in search results, FTSE's own notice could not be opened from the build sandbox. Pure.
 */
import type { CalendarEvent } from "./types";

export const FTSE_STEPS = [
  { date: "2026-09-18", from: 0, to: 10 },
  { date: "2027-03-19", from: 10, to: 30 },
  { date: "2027-06-18", from: 30, to: 65 },
  { date: "2027-09-17", from: 65, to: 100 },
] as const;

/** The next step on or after `today` (a Hanoi day). */
export const nextFtseStep = (today: string) => FTSE_STEPS.find((s) => s.date >= today) ?? null;
/** The calendar's title for a step; `calTitle` reads it back into the reader's language. */
export const ftseTitle = (s: { from: number; to: number }) => `FTSE index step for Vietnam (${s.from}% to ${s.to}%)`;

/**
 * All shares listed in Hanoi (HNX) move to HOSE: last day on HNX Dec 23 2026, no trading of them on Dec 24 and 25, first
 * day on HOSE Dec 28. UPCoM and derivatives stay with HNX. Source: Vietnam Exchange's notice as reported by CafeF,
 * Sep 30 2026 (https://cafef.vn/nong-toan-bo-co-phieu-niem-yet-tren-hnx-sap-chuyen-sang-hose-188260930192254094.chn).
 * From Dec 28 the shares count in the VN-Index and HNX-Index and HNX30 stop (`INDEX_ENDS` in config.ts): CafeF, Dec 14
 * and 20 2026, read in search results.
 */
export const HNX_MOVE = [
  { date: "2026-12-23", title: "Last trading day of HNX shares before the move to HOSE" },
  { date: "2026-12-24", title: "HNX shares pause for two days" },
  { date: "2026-12-28", title: "Former HNX shares start trading on HOSE and count in the VN-Index" },
] as const;

/**
 * VN30 index futures expire on the third Thursday of each month (HNX rule; a holiday moves it to the
 * previous session, which isn't modeled). Expiry days often bring sharp moves in VN30 large caps.
 */
export function vnFuturesExpiry(from: string, to: string): CalendarEvent[] {
  const out: CalendarEvent[] = [];
  const start = new Date(from + "T12:00:00Z");
  for (let i = 0; i < 3; i++) {
    const y = start.getUTCFullYear();
    const m = start.getUTCMonth() + i;
    const first = new Date(Date.UTC(y, m, 1, 12));
    const thursday = 1 + ((4 - first.getUTCDay() + 7) % 7) + 14;
    const date = new Date(Date.UTC(y, m, thursday, 12)).toISOString().slice(0, 10);
    if (date >= from && date <= to) out.push({ date, time: "14:45 ICT", kind: "macro", title: "VN30 futures expiry", importance: 2 });
  }
  return out;
}

/** Known days ahead for Vietnamese shares: FTSE's index steps and the move of HNX shares to HOSE. */
export const vnEvents = (from: string, to: string): CalendarEvent[] =>
  [...FTSE_STEPS.map((s) => ({ date: s.date, time: "after close", title: ftseTitle(s) })), ...HNX_MOVE]
    .filter((e) => e.date >= from && e.date <= to)
    .map((e) => ({ ...e, kind: "macro", importance: 2 }));
