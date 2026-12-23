/**
 * "Up next" catalysts: earnings for the user's tickers + US macro releases.
 * Every source is optional; the panel just shows what loaded.
 *  - FOMC: hard-coded from the Fed's published 2026 and 2027 schedules (update yearly).
 *  - BLS (CPI, jobs, PPI, JOLTS): BLS release-schedule iCal feed, when reachable.
 *  - Earnings: Finnhub (with FINNHUB_API_KEY), for US companies only. Without a key: Nasdaq's public calendar, which
 *    refuses most servers.
 */
import { createHash } from "node:crypto";
import { getJSON, setJSON } from "./store";
import type { CalendarEvent, Interest } from "./types";
import { dayIn, NY } from "./dates";
import { FTSE_STEPS, ftseTitle, HNX_MOVE } from "./vn-events";
import { USER_AGENT } from "./user-agent";
import { finnhubEarnings, isFinnhubSymbol } from "./finnhub";

// Decision day (second day of each meeting). Statement 2:00 PM ET, press conference 2:30 PM ET.
// Source: https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm (2026), and the Fed's revised 2027
// schedule of Nov 12 2026 (https://www.federalreserve.gov/newsevents/pressreleases/monetary20261112a.htm): the last
// meeting moved from Dec 7-8 to Nov 16-17; Oct 26-27 is a strategy-only meeting with no policy decision, so it is not
// listed. The Fed marks each date tentative until the meeting before it confirms it. Which 2027 meetings carry
// projections (SEP_MONTHS covers Mar, Jun, Sep) was not checked for Nov 17.
const FOMC: Record<number, string[]> = {
  2026: ["2026-01-28", "2026-03-18", "2026-04-29", "2026-06-17", "2026-07-29", "2026-09-16", "2026-10-28", "2026-12-09"],
  2027: ["2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"],
};
const SEP_MONTHS = new Set(["03", "06", "09", "12"]); // meetings with economic projections (dot plot)

const WINDOW_DAYS = 21;
const CACHE_HOURS = 6;
const GAPS_HOURS = 0.5;

/** The limit covers the body too, not only the headers. */
const get = (url: string, headers: Record<string, string> = {}, ms = 8000): Promise<Response> =>
  fetch(url, { headers: { "User-Agent": USER_AGENT, ...headers }, signal: AbortSignal.timeout(ms), cache: "no-store" });

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function fomcEvents(from: string, to: string): { events: CalendarEvent[]; covered: boolean } {
  const years = new Set([Number(from.slice(0, 4)), Number(to.slice(0, 4))]);
  const covered = [...years].every((y) => FOMC[y]);
  const events = Object.values(FOMC)
    .flat()
    .filter((d) => d >= from && d <= to)
    .map((d) => ({
      date: d,
      time: "14:00 ET",
      kind: "macro" as const,
      title: SEP_MONTHS.has(d.slice(5, 7)) ? "FOMC rate decision + projections" : "FOMC rate decision",
      importance: 3 as const,
    }));
  return { events, covered };
}

/**
 * VN30 index futures expire on the third Thursday of each month (HNX rule; a holiday moves it to the
 * previous session, which isn't modeled). Expiry days often bring sharp moves in VN30 large caps.
 * Exported for tests.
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

/** Known days ahead for Vietnamese shares (vn-events.ts): FTSE's index steps and the move of HNX shares to HOSE. Exported for tests. */
export const vnEvents = (from: string, to: string): CalendarEvent[] =>
  [...FTSE_STEPS.map((s) => ({ date: s.date, time: "after close", title: ftseTitle(s) })), ...HNX_MOVE]
    .filter((e) => e.date >= from && e.date <= to)
    .map((e) => ({ ...e, kind: "macro", importance: 2 }));

const BLS_RELEASES: [RegExp, string, 1 | 2 | 3][] = [
  [/consumer price index/i, "CPI inflation", 3],
  [/employment situation/i, "Jobs report (nonfarm payrolls)", 3],
  [/producer price index/i, "PPI inflation", 2],
  [/job openings and labor turnover/i, "JOLTS job openings", 2],
];

/** Parse a BLS iCal feed. Exported for tests. */
export function parseBlsIcs(ics: string, from: string, to: string): CalendarEvent[] {
  const out: CalendarEvent[] = [];
  const unfolded = ics.replace(/\r?\n[ \t]/g, "");
  for (const block of unfolded.split("BEGIN:VEVENT").slice(1)) {
    const summary = block.match(/\nSUMMARY[^:]*:(.*)/)?.[1]?.trim() ?? "";
    const start = block.match(/\nDTSTART[^:]*:(\d{8})(?:T(\d{2})(\d{2}))?/);
    if (!start) continue;
    const date = `${start[1].slice(0, 4)}-${start[1].slice(4, 6)}-${start[1].slice(6, 8)}`;
    if (date < from || date > to) continue;
    const match = BLS_RELEASES.find(([re]) => re.test(summary));
    if (!match) continue;
    out.push({ date, time: start[2] ? `${start[2]}:${start[3]} ET` : "08:30 ET", kind: "macro", title: match[1], importance: match[2] });
  }
  return out;
}

async function blsEvents(from: string, to: string): Promise<CalendarEvent[]> {
  const res = await get("https://www.bls.gov/schedule/news_release/bls.ics", { Accept: "text/calendar,*/*" });
  if (!res.ok) throw new Error(`BLS ${res.status}`);
  return parseBlsIcs(await res.text(), from, to);
}

const hourLabel = (h: string) => (h === "bmo" ? "before open" : h === "amc" ? "after close" : undefined);

/**
 * Earnings days from Finnhub, one question per company. V_41: a symbol without an answer (an index, a Vietnamese
 * share, a refused request) used to throw away the answers for all the others and send us to Nasdaq, which refuses
 * our honest name. Now each one stands for itself, and `missing` names the companies nobody could tell us about.
 */
async function earningsOf(tickers: string[], from: string, to: string): Promise<{ events: CalendarEvent[]; missing: string[] }> {
  const got = await Promise.all(tickers.map(async (t) => ({ t, days: await finnhubEarnings(t, from, to) })));
  return {
    missing: got.filter((g) => !g.days).map((g) => g.t),
    events: got.flatMap(({ t, days }) =>
      (days ?? []).map((e) => ({
        date: e.date,
        time: e.hour && hourLabel(e.hour),
        kind: "earnings" as const,
        ticker: t,
        title: `${t} earnings${e.estimate != null ? ` (EPS est. ${e.estimate.toFixed(2)})` : ""}`,
        importance: 2 as const,
      })),
    ),
  };
}

/** Nasdaq's public calendar: one request per weekday, filtered to our tickers. */
async function nasdaqEarnings(tickers: string[], from: string, to: string): Promise<{ events: CalendarEvent[]; missing: string[] }> {
  const want = new Set(tickers);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = new Date(d + "T12:00:00Z").getUTCDay();
    if (wd !== 0 && wd !== 6) days.push(d);
  }
  const out: CalendarEvent[] = [];
  let failures = 0;
  await Promise.all(
    days.map(async (d) => {
      try {
        const res = await get(`https://api.nasdaq.com/api/calendar/earnings?date=${d}`, { Accept: "application/json, text/plain, */*" });
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        for (const r of (j?.data?.rows ?? []) as { symbol: string; time?: string; epsForecast?: string }[]) {
          if (!want.has(r.symbol)) continue;
          out.push({
            date: d,
            time: r.time === "time-pre-market" ? "before open" : r.time === "time-after-hours" ? "after close" : undefined,
            kind: "earnings",
            ticker: r.symbol,
            title: `${r.symbol} earnings${r.epsForecast ? ` (EPS est. ${r.epsForecast})` : ""}`,
            importance: 2,
          });
        }
      } catch {
        failures++;
      }
    }),
  );
  if (failures === days.length && days.length) throw new Error("Nasdaq calendar unreachable");
  return { events: out, missing: [] };
}

export interface CalendarData {
  generatedAt: string;
  events: CalendarEvent[];
  notes: string[];
  /** Companies whose earnings days nobody could tell us: asked again sooner. */
  gaps?: boolean;
}

export async function buildCalendar(interests: Interest[], now = new Date()): Promise<CalendarData> {
  const from = dayIn(NY, now);
  const to = addDays(from, WINDOW_DAYS);
  const notes: string[] = [];
  const events: CalendarEvent[] = [];

  const f = fomcEvents(from, to);
  events.push(...f.events);
  if (!f.covered) notes.push("FOMC dates for next year aren't in the app yet (update src/lib/calendar.ts).");

  const tickers = [...new Set(interests.flatMap((i) => i.tickers))];
  if (tickers.some((t) => t.toUpperCase().endsWith(".VN"))) events.push(...vnFuturesExpiry(from, to), ...vnEvents(from, to));
  const companies = tickers.filter(isFinnhubSymbol);
  const [bls, earnings] = await Promise.allSettled([
    blsEvents(from, to),
    !companies.length ? { events: [], missing: [] } : (process.env.FINNHUB_API_KEY ? earningsOf : nasdaqEarnings)(companies, from, to),
  ]);
  if (bls.status === "fulfilled") events.push(...bls.value);
  else notes.push(`Economic releases unavailable (${(bls.reason as Error).message}).`);
  if (earnings.status === "fulfilled") {
    events.push(...earnings.value.events);
    if (earnings.value.missing.length) notes.push(`Earnings dates unavailable for ${earnings.value.missing.join(", ")}.`);
  }
  else notes.push(`Earnings dates unavailable (${(earnings.reason as Error).message}).`);

  const seen = new Set<string>();
  const unique = events.filter((e) => {
    const k = `${e.date}|${e.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  unique.sort((a, b) => a.date.localeCompare(b.date) || b.importance - a.importance);
  const gaps = earnings.status === "rejected" || earnings.value.missing.length > 0;
  return { generatedAt: now.toISOString(), events: unique, notes, ...(gaps ? { gaps } : {}) };
}

/** Cached calendar; rebuilt at most every few hours or when interests change. */
export async function getCalendar(interests: Interest[], { force = false } = {}): Promise<CalendarData> {
  const key = `calendar:${interests.flatMap((i) => i.tickers).sort().join(",")}`.slice(0, 200);
  const slot = `calendar:${createHash("sha1").update(key).digest("hex").slice(0, 12)}`;
  const cached = await getJSON<CalendarData & { key: string }>(slot);
  const fresh = cached && cached.key === key && Date.now() - new Date(cached.generatedAt).getTime() < (cached.gaps ? GAPS_HOURS : CACHE_HOURS) * 3600_000;
  if (fresh && !force) {
    // Drop events that are now in the past.
    const today = dayIn(NY);
    return { ...cached, events: cached.events.filter((e) => e.date >= today) };
  }
  const data = await buildCalendar(interests);
  await setJSON(slot, { ...data, key });
  return data;
}

export function calendarAsText(events: CalendarEvent[]): string {
  if (!events.length) return "(no scheduled catalysts found)";
  return events
    .slice(0, 15)
    .map((e) => `${e.date}${e.time ? ` ${e.time}` : ""}: ${e.title}`)
    .join("\n");
}
