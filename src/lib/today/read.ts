/**
 * V_42: what the page of the next 24 hours needs from outside, one snapshot for every reader and market: where each index is, its
 * levels, which large US companies report, and which large Vietnamese shares go without their dividend. No database command and no AI.
 * Each part has its own last good value; a part nobody answered is named in `missing`, and the page says so.
 */
import { dayIn, HANOI, NY } from "../dates";
import { dayReader, getJson, inTime, keeper } from "../day-parts";
import { finnhubReporting } from "../finnhub";
import { HOME_IDS, type HomeId } from "../home-id";
import { HOME_MARKETS } from "../home-markets";
import type { Row } from "../long/math";
import { addDays, closeUtc, lastFinishedSession, nextTradingDay } from "../markets";
import { currentQuotes } from "../quote";
import { SOURCE_NAMES } from "../source-names";
import { parseEvents } from "../stock/facts";
import { US_COMPANIES } from "../stock/us-companies";
import { rowsOf, VND } from "../vndirect";
import { BIG_VN, bigVnName } from "../vnlist";
import { vndirectDaily } from "../vnmarket";
import { shared } from "../keep-outside";
import { hasWorldDaily, worldDaily } from "../worldmarket";
import { levelsOf, type Levels } from "./levels";
import type { DividendDay, ResultsDay } from "./line";

export interface IndexNow {
  changePct: number;
  /** The exchange's day it belongs to; `live`: that session is still on. */
  session: string;
  live: boolean;
  source: string;
}
export type TodayPart = "indexes" | "levels" | "results" | "dividends";
export interface TodayData {
  at: string;
  indexes: Partial<Record<HomeId, IndexNow>>;
  levels: Partial<Record<HomeId, Levels>>;
  results: ResultsDay[];
  dividends: DividendDay[];
  missing: TodayPart[];
}

const HOUR = 3600_000;
const QUOTES_MS = 6000;
const LEVELS_MS = 9000;
/** A year of closes, and the slack `levelsOf` asks for. */
const DAYS = 400;
const DAYS_AHEAD = 3;
/** Companies named for one bell: the largest by expected sales. */
const PER_BELL = 5;

/** The largest few of each day and bell, by the names we know. Pure. */
export function largest(all: { symbol: string; date: string; hour?: "bmo" | "amc"; size: number }[]): ResultsDay[] {
  const by = new Map<string, typeof all>();
  for (const r of all) if (US_COMPANIES.has(r.symbol)) by.set(`${r.date} ${r.hour ?? ""}`, [...(by.get(`${r.date} ${r.hour ?? ""}`) ?? []), r]);
  return [...by.values()].flatMap((list) =>
    list
      .sort((a, b) => b.size - a.size)
      .slice(0, PER_BELL)
      .map(({ symbol, date, hour }) => ({ symbol, name: US_COMPANIES.get(symbol)!.name.split(" (")[0], date, ...(hour ? { hour } : {}) })),
  );
}

/** Dividends still to come out of one table for many companies. Pure. */
export function dividendsIn(j: unknown, today: string): DividendDay[] {
  const by = new Map<string, unknown[]>();
  for (const r of rowsOf(j)) by.set(String(r.code), [...(by.get(String(r.code)) ?? []), r]);
  return [...by].flatMap(([code, rows]) =>
    parseEvents({ data: rows }, today).flatMap((d): DividendDay[] => ((d.kind === "cash" || d.kind === "shares" || d.kind === "bonus") && d.date >= today && d.amount ? [{ symbol: `${code}.VN`, name: bigVnName(code) ?? code, date: d.date, kind: d.kind, amount: d.amount }] : [])),
  );
}

const slow = keeper(8);
const ends = keeper(1);
/** A year of daily closes of the 11 home indexes, read once an hour. */
const indexCloses = (now: Date): Promise<Map<string, Row[]> | null> =>
  slow.get("closes", now.getTime(), HOUR, async () => {
    const world = HOME_IDS.filter((id) => id !== "vn").map(symbol);
    const rows = new Map(
      await shared<[string, Row[]][]>(
        "closes",
        3 * HOUR,
        now.getTime(),
        async () => {
          const got = await Promise.all([worldDaily(world, DAYS), vndirectDaily([HOME_MARKETS.vn.index], DAYS)]);
          return got.flatMap((m) => [...m].map(([s, bars]): [string, Row[]] => [s, bars.map((b): Row => [dayIn("UTC", b.t * 1000), b.c])]));
        },
        (l) => l.length > world.filter(hasWorldDaily).length, // all of them, and Vietnam's
      ),
    );
    if (!rows.size) throw new Error("no closes");
    return rows;
  });
const symbol = (id: HomeId) => HOME_MARKETS[id].index;
type Quotes = Awaited<ReturnType<typeof currentQuotes>>;
/** One index's finished days: a price from inside today's session is no close. Pure. */
export function finished(id: HomeId, all: Row[], quotes: Quotes | null, now: Date): Row[] {
  const done = lastFinishedSession(symbol(id), now);
  const rows = all.filter(([d]) => d <= done);
  const q = quotes?.find((x) => x.symbol === symbol(id) && x.basis === "level");
  // The daily table comes a day late for some exchanges: the finished session of the quote is its next row, when it is the very next one.
  return rows.length > 0 && !!q && q.session <= done && q.session === nextTradingDay(rows.at(-1)![0], HOME_MARKETS[id].tz) ? [...rows, [q.session, q.price]] : rows;
}
/** A year of finished daily closes of the home indexes, for all day pages, 5 minutes old at most; an index without any is left out. */
export const finishedCloses = (now: Date): Promise<Map<HomeId, Row[]> | null> =>
  ends.get("ends", now.getTime(), 5 * 60_000, async () => {
    const [quotes, closes] = await Promise.all([inTime(currentQuotes(HOME_IDS.map(symbol), { now }), QUOTES_MS), inTime(indexCloses(now), LEVELS_MS)]);
    if (!closes) throw new Error("no closes");
    return new Map(HOME_IDS.flatMap((id) => (closes.get(symbol(id))?.length ? [[id, finished(id, closes.get(symbol(id))!, quotes, now)] as const] : [])));
  });
const reader = dayReader<TodayData>(
  () => 5 * 60_000,
  async (now) => {
    const out: TodayData = { at: now.toISOString(), indexes: {}, levels: {}, results: [], dividends: [], missing: [] };
    const [quotes, closes, results, dividends] = await Promise.all([
      inTime(currentQuotes(HOME_IDS.map(symbol), { now }), QUOTES_MS),
      inTime(indexCloses(now), LEVELS_MS),
      slow.get("results", now.getTime(), 6 * HOUR, async () => {
        const from = addDays(dayIn(NY, now), -1);
        const all = await finnhubReporting(from, addDays(from, DAYS_AHEAD + 1));
        if (!all) throw new Error("no results calendar");
        return largest(all);
      }),
      slow.get("dividends", now.getTime(), 6 * HOUR, async () => {
        const codes = BIG_VN.filter((s) => !/^(E1|FUE)/.test(s)).map((s) => s.slice(0, -3));
        return dividendsIn(await getJson(`${VND}/events?q=code:${codes.join(",")}~locale:VN~type:DIVIDEND,STOCKDIV,KINDDIV&size=100&sort=effectiveDate:desc`), addDays(dayIn(HANOI, now), -1));
      }),
    ]);
    for (const id of HOME_IDS) {
      const all = closes?.get(symbol(id)) ?? [];
      const rows = finished(id, all, null, now);
      const q = quotes?.find((x) => x.symbol === symbol(id) && x.basis === "level");
      const levels = levelsOf(finished(id, all, quotes, now));
      if (levels) out.levels[id] = levels;
      const [prev, last] = rows.slice(-2);
      if (q) out.indexes[id] = { changePct: q.changePct, session: q.session, live: q.intraday && q.state !== "after" && q.state !== "closed" && now < closeUtc(q.session, HOME_MARKETS[id].tz), source: SOURCE_NAMES[q.source] ?? q.source };
      else if (last) out.indexes[id] = { changePct: (last[1] / prev[1] - 1) * 100, session: last[0], live: false, source: SOURCE_NAMES[id === "vn" ? "vndirect" : "vndirect-world"] ?? "VNDirect" };
    }
    out.results = results ?? [];
    out.dividends = dividends ?? [];
    for (const [part, ok] of [["indexes", Object.keys(out.indexes).length], ["levels", Object.keys(out.levels).length], ["results", results], ["dividends", dividends]] as const) if (!ok) out.missing.push(part);
    return out;
  },
);
export const todayData = (now = new Date()): Promise<TodayData> => reader.get(now);
/** Tests only. */
export const clearToday = () => {
  reader.clear();
  slow.clear();
  ends.clear();
};
