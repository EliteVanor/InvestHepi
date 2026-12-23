/**
 * "Up next" catalysts: earnings for the user's tickers + US macro releases.
 * Every source is optional; the panel just shows what loaded.
 *  - Rate decisions and US releases: typed in from the official schedules (releases.ts, update yearly). The labor bureau's own
 *    calendar feed refuses servers, so it is not asked any more (V_42).
 *  - Earnings: Finnhub (with FINNHUB_API_KEY), for US companies only. Without a key: Nasdaq's public calendar, which
 *    refuses most servers.
 */
import { createHash } from "node:crypto";
import { getJSON, setJSON } from "./store";
import type { CalendarEvent, Interest } from "./types";
import { dayIn, NY } from "./dates";
import { clockName, listsEnding, RELEASES, releasesBetween, type Release } from "./releases";
import { FTSE_STEPS, ftseTitle, HNX_MOVE } from "./vn-events";
import { USER_AGENT } from "./user-agent";
import { finnhubEarnings, isFinnhubSymbol } from "./finnhub";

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

/** Another country's bank belongs on a tab that follows that country's market. */
const BANK_OF: [RegExp, Release["where"]][] = [
  [/^\^(GDAXI|STOXX50E|FCHI|IBEX)$/, "eu"],
  [/^\^FTSE$/, "gb"],
  [/^\^N225$/, "jp"],
  [/^\^KS11$/, "kr"],
];
/** The official dates of the window: US ones for everybody, the others where the tickers follow that market. `ended`: lists that stop inside it. Exported for tests. */
export function officialEvents(from: string, to: string, tickers: string[] = []): { events: CalendarEvent[]; ended: boolean } {
  const places = new Set<Release["where"]>(["us", ...BANK_OF.filter(([re]) => tickers.some((t) => re.test(t))).map(([, w]) => w)]);
  const events = releasesBetween(from, to)
    .filter((r) => places.has(RELEASES[r.id].where))
    .map(({ id, date }): CalendarEvent => {
      const r = RELEASES[id];
      return { date, ...(r.at ? { time: `${r.at} ${clockName(r.tz)}` } : {}), kind: "macro", title: id === "fed" && SEP_MONTHS.has(date.slice(5, 7)) ? `${r.title} + projections` : r.title, importance: r.importance };
    });
  return { events, ended: listsEnding(to).some((id) => places.has(RELEASES[id].where)) };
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

  const tickers = [...new Set(interests.flatMap((i) => i.tickers))];
  const official = officialEvents(from, to, tickers);
  events.push(...official.events);
  if (official.ended) notes.push("Economic releases incomplete: a list in src/lib/releases.ts ends inside this window.");
  if (tickers.some((t) => t.toUpperCase().endsWith(".VN"))) events.push(...vnFuturesExpiry(from, to), ...vnEvents(from, to));
  const companies = tickers.filter(isFinnhubSymbol);
  const [earnings] = await Promise.allSettled([
    !companies.length ? { events: [], missing: [] } : (process.env.FINNHUB_API_KEY ? earningsOf : nasdaqEarnings)(companies, from, to),
  ]);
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
