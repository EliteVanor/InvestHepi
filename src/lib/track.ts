/**
 * Track record: log the AI's prediction calls and grade them against real closes.
 *
 * Calls come from the prediction runs (predictions.ts), two a weekday per market:
 *  - "before market" (phase pre): a daily call graded at that session's close on the ticker's own
 *    exchange, measured from the previous close; plus a weekly call graded at the close of the 5th
 *    weekday counting the prediction day (a holiday there: the previous full session).
 *  - "mid-day" (phase mid): a daily call graded at the same close, measured from the price at the time
 *    of the call (`baseChg`, its move since the previous close, so it works with any price series).
 *    Without a live price that day it's graded from the previous close but not counted in the
 *    headline (`noLiveBase`): headlines could already say how the morning went.
 * A weekday with no session (a holiday) gets "market closed, not graded" (`closed`), but only when a later
 * bar proves the exchange traded after it (or a holiday in `holidays.ts`); a missing bar with nothing after it is an
 * outage: the call waits (looked up every 6 h) and after 10 days is `expired`, not graded. A close the daily
 * source hasn't posted yet comes from an intraday series: graded within the hour as `provisional`,
 * re-graded from the official close when it's posted.
 *
 * Ids: <session>:<ticker>:d (before market), :m (mid-day), :w (weekly). Calls from before v18 have
 * no phase and count as before market (they came from the 08:15 Hanoi run).
 */
import { freshenQuotes, getQuotes } from "./market";
import { isHoliday } from "./holidays";
import { WORLD_GROUPS } from "./config";
import { CATEGORIES, type Category } from "./track-view";
import { SETTLE_MINS, WORLD_MARKETS, calendarKey, closeUtc, dailyTarget, localNow, nextTradingDay, nthWeekday, sessionClosed, type Phase } from "./markets";
import { exchangeTz } from "./symbols";
import { getJSON, setJSON } from "./store";
import type { Action, Call, Direction, Interest, Outlook } from "./types";

export { sessionClosed } from "./markets";
export { CATEGORIES, type Category } from "./track-view";

const KEY = "calls";
const MAX_CALLS = 3000;

export const horizonOf = (c: Pick<Call, "id">): "d" | "w" => (c.id.endsWith(":w") ? "w" : "d");
export const phaseOf = (c: Pick<Call, "id" | "phase">): Phase => c.phase ?? (c.id.endsWith(":m") ? "mid" : "pre");
/** Which of the three records a call belongs to (`Category`, owner Dec 4). */
export const categoryOf = (c: Pick<Call, "id" | "phase">): Category => (horizonOf(c) === "w" ? "week" : phaseOf(c));
/** The session a call is graded on: its own for daily calls, the 5th trading day counting it (holidays skipped) for weekly ones. */
export const gradeDateOf = (c: Pick<Call, "id" | "date" | "endDate" | "ticker">) => c.endDate ?? (horizonOf(c) === "w" ? nthWeekday(c.date, 5, calendarKey(c.ticker)) : c.date);

/**
 * Date of the next regular session that has not opened yet on the ticker's own exchange. Calls before v18 targeted this; it's kept for reports and old tests.
 */
export function targetSession(now: Date, ticker = "SPY"): string {
  const t = dailyTarget(now, ticker);
  return t.opened ? nextTradingDay(t.date, t.tz) : t.date;
}

export async function loadCalls(key = KEY): Promise<Call[]> {
  return (await getJSON<Call[]>(key)) ?? [];
}

export interface RecordOptions {
  phase?: Phase;
  /** Per ticker: its move since the previous close (%) in the session the call is graded on, when known. */
  live?: Map<string, number>;
}

export async function recordCalls(outlook: Outlook[], interests: Interest[], provider: string, now = new Date(), key = KEY, opts: RecordOptions = {}): Promise<Call[]> {
  if (provider === "rules") return []; // only grade real analyses
  const tracked = new Map<string, Interest>();
  for (const it of interests) for (const t of it.tickers) tracked.set(t.toUpperCase(), it);
  const calls = await loadCalls(key);
  const phase = opts.phase ?? "pre";
  const out: Call[] = [];
  for (const o of outlook) {
    const it = tracked.get(o.ticker);
    if (!it) continue;
    const weekly = o.horizon === "this week";
    const target = dailyTarget(now, o.ticker);
    const id = `${target.date}:${o.ticker}:${weekly ? "w" : phase === "mid" ? "m" : "d"}`;
    const chg = opts.live?.get(o.ticker);
    const call: Call = {
      id,
      date: target.date,
      madeAt: now.toISOString(),
      interest: it.name,
      ticker: o.ticker,
      direction: o.direction,
      confidence: o.aiConfidence ?? o.confidence, // the model's own number: calibration learns from it
      action: o.action,
      provider,
      phase,
      ...(weekly ? { endDate: nthWeekday(target.date, 5, target.tz) } : {}),
      // Made after the open: measured from the price then; without one it can't count in the headline.
      ...(target.opened ? (chg != null && Number.isFinite(chg) ? { baseChg: Number(chg.toFixed(3)) } : { noLiveBase: true }) : {}),
    };
    const i = calls.findIndex((c) => c.id === id);
    if (i >= 0) calls[i] = call;
    else calls.push(call);
    out.push(call);
  }
  await setJSON(key, calls.slice(-MAX_CALLS));
  return out;
}

/**
 * The clock that decides when a ticker's session is over: its own exchange, except an ETF stand-in
 * (`proxy`), whose bars follow New York hours whatever index it tracks.
 */
const gradeTz = (ticker: string, proxy?: string) => calendarKey(ticker, proxy);

/** When a pending call can be graded: its graded session's close plus settling, in UTC. */
export function gradesAfter(c: Pick<Call, "date" | "ticker" | "id" | "proxy"> & { endDate?: string }): string {
  const tz = gradeTz(c.ticker, c.proxy);
  return new Date(closeUtc(gradeDateOf(c), tz).getTime() + SETTLE_MINS * 60_000).toISOString();
}

/**
 * The band a "flat" call must stay inside, in %: about a third of the ticker's typical daily move
 * over the 20 sessions before the call (0.15-1.5%), wider for weekly calls (x sqrt 5). A fixed 0.5%
 * was too loose for a quiet index and too tight for a volatile stock.
 */
export function flatBand(closes: number[], weekly: boolean): number {
  const c = closes.slice(-21);
  const moves = c.slice(1).map((v, i) => Math.abs((v - c[i]) / c[i]) * 100).filter(Number.isFinite);
  const typical = moves.length >= 5 ? moves.reduce((a, b) => a + b, 0) / moves.length : 1;
  const day = Math.min(1.5, Math.max(0.15, typical * 0.35));
  return Number((weekly ? day * Math.sqrt(5) : day).toFixed(2));
}

/** A call this long past its close that still has no bar is looked up every 6 h, not every hour. */
const OVERDUE_MS = 48 * 3600_000;
const RECHECK_MS = 6 * 3600_000;
/** No bar for 10 days after the close (a source outage, or older than the price history reaches): given up. */
const EXPIRE_AFTER_MS = 10 * 86_400_000;

const msPastClose = (c: Call, now: Date) => now.getTime() - closeUtc(gradeDateOf(c), gradeTz(c.ticker, c.proxy)).getTime();

/**
 * Ungraded calls that nothing could grade: an old one is retried every 6 h (`checkedAt`), and after 10
 * days it's `expired` (not graded, counted apart from "market closed"). Returns whether anything changed.
 */
function settleStale(calls: Call[], now: Date, looked: Set<Call>): boolean {
  let changed = false;
  for (const c of calls) {
    if (c.correct !== undefined || c.gradedAt || c.provisional) continue;
    const age = msPastClose(c, now);
    if (age > EXPIRE_AFTER_MS) {
      c.expired = true;
      c.gradedAt = now.toISOString();
      changed = true;
    } else if (age > OVERDUE_MS && looked.has(c)) {
      c.checkedAt = now.toISOString();
      changed = true;
    }
  }
  return changed;
}

/** Overdue and looked up recently without luck: not worth another fetch yet. */
const resting = (c: Call, now: Date) => !!c.checkedAt && msPastClose(c, now) > OVERDUE_MS && now.getTime() - new Date(c.checkedAt).getTime() < RECHECK_MS;

export async function gradeCalls(now = new Date(), key = KEY): Promise<number> {
  const calls = await loadCalls(key);
  // Up/down calls graded before v17 with a move inside the band become "no result" (one-time, cheap).
  let fixed = 0;
  for (const c of calls) if (c.correct !== undefined && c.direction !== "flat" && c.band != null && c.returnPct != null && Math.abs(c.returnPct) < c.band) {
    c.correct = undefined;
    c.noResult = true;
    fixed++;
  }
  // Due: ungraded calls whose graded session has closed, and provisional grades waiting for the official close.
  const pending = calls.filter((c) => c.provisional || (c.correct === undefined && !c.gradedAt && sessionClosed(gradeDateOf(c), gradeTz(c.ticker, c.proxy), now) && !resting(c, now)));
  if (!pending.length) {
    if (settleStale(calls, now, new Set()) || fixed) await setJSON(key, calls);
    return 0;
  }
  const tickers = [...new Set(pending.map((c) => c.ticker))];
  // Fresh prices only (never the stale fallback), fetched in one batch. Daily sources post a close hours
  // later (Nasdaq's history in the evening, VNDirect's world closes the next morning), so a close they
  // haven't posted yet is taken from an intraday series (freshenQuotes): graded within the hour,
  // marked provisional, and re-graded from the official close once it's posted.
  const official = await getQuotes(tickers, { allowStale: false });
  const officialBy = new Map(official.map((q) => [q.symbol, q]));
  const quotes = new Map((await freshenQuotes(official, now)).map((q) => [q.symbol, q]));
  let graded = 0;
  let learned = false;
  for (const c of pending) {
    const q = quotes.get(c.ticker);
    if (!q) continue;
    // Remember which ticker is priced by an ETF stand-in (it grades on New York's clock), so the shown
    // grade time and the due check use the same clock as the grading below.
    if (c.proxy !== q.proxy) {
      if (q.proxy) c.proxy = q.proxy;
      else delete c.proxy;
      learned = true;
    }
    const tz = gradeTz(c.ticker, q.proxy);
    const end = gradeDateOf(c);
    const officialDates = new Set(officialBy.get(c.ticker)?.history.map(([d]) => d) ?? []);
    // Only finished sessions: today's bar is a live price until the exchange has closed.
    const hist = q.history.filter(([d]) => sessionClosed(d, tz, now));
    const before = hist.filter(([d]) => d < c.date);
    const base = before.at(-1);
    if (!base) continue;
    const weekly = horizonOf(c) === "w";
    let out = hist.find(([d]) => d === end);
    if (!out) {
      if (c.provisional) continue;
      // No bar for the graded session: still being posted, a source outage, or the market was closed that
      // day. Only a LATER bar (the exchange traded after it) or a holiday in the table (`isHoliday`) says closed; otherwise it
      // stays pending (retried every 6 h once overdue, `expired` after 10 days).
      const later = hist.some(([d]) => d > end) || isHoliday(tz, end);
      if (!later) continue;
      const inside = weekly ? hist.filter(([d]) => d >= c.date && d < end).at(-1) : undefined;
      if (!inside) {
        // Daily call on a holiday (or a whole week of them): market closed, not graded.
        c.closed = true;
        c.gradedAt = now.toISOString();
        graded++;
        continue;
      }
      out = inside; // weekly: the previous full session
    }
    const viaIntraday = !officialDates.has(out[0]) || !officialDates.has(base[0]) ? q.closeVia : undefined;
    // A provisional grade is only redone once the official close is in.
    if (c.provisional && viaIntraday) continue;
    const fromPrev = out[1] / base[1];
    // Calls made during the session are measured from the price at that moment.
    const r = (c.baseChg != null ? fromPrev / (1 + c.baseChg / 100) - 1 : fromPrev - 1) * 100;
    // Half a session left moves about sqrt(1/2) of a full one, so its band is narrower.
    const band = Number((flatBand(before.map(([, v]) => v), weekly) * (c.baseChg != null ? Math.SQRT1_2 : 1)).toFixed(2));
    c.baseClose = base[1];
    c.outcomeClose = out[1];
    c.returnPct = r;
    c.band = band;
    if (out[0] !== end) c.gradedOn = out[0];
    c.correct = undefined;
    c.noResult = undefined;
    // A move inside the band says nothing about an up/down call: graded, but "no result" (not a miss).
    if (c.direction !== "flat" && Math.abs(r) < band) c.noResult = true;
    else c.correct = c.direction === "up" ? r > 0 : c.direction === "down" ? r < 0 : Math.abs(r) < band;
    if (viaIntraday) c.provisional = viaIntraday;
    else delete c.provisional;
    c.gradedAt = now.toISOString();
    graded++;
  }
  if (settleStale(calls, now, new Set(pending)) || graded || fixed || learned) await setJSON(key, calls);
  return graded;
}

/** Local wall-clock of when a call was made, on its exchange's clock (for labels). */
export function madeLocal(c: Pick<Call, "madeAt" | "ticker">): { date: string; mins: number } {
  return localNow(new Date(c.madeAt), exchangeTz(c.ticker));
}

export interface Bucket {
  label: string;
  n: number;
  hits: number;
  avgConfidence: number;
}

/** A hit rate with its 90% range (Wilson): small samples get wide ranges, as they should. */
export interface Rate {
  n: number;
  hits: number;
  rate: number | null;
  low: number | null;
  high: number | null;
}

/** Everything one record shows: the whole book, or one category of call. */
export interface CategoryStats {
  total: number;
  graded: number;
  /** All graded calls (direction and flat), as before. */
  hitRate: number | null;
  /**
   * Up/down calls only: the headline. `base` is how often an "always up" call would have been right
   * on the same calls (markets rise more often than not), `skill` the hit rate minus that.
   */
  direction: Rate & {
    base: number | null;
    skill: number | null;
    noResult: number;
    /** Up/down calls behind the rate (several calls on one ticker and day share one outcome, so `n` counts days). */
    calls: number;
    /**
     * Mid-day only: how often "follow the morning move" (call the way the price had moved since the previous
     * close when the call was made) would have been right on the rest of the day, over the same ticker-days;
     * `followSkill` is the hit rate minus that. null when no counted call has a starting move.
     */
    followBase?: number | null;
    followSkill?: number | null;
  };
  /** Graded but kept out of every rate: made during the session without a live price that day. */
  uncounted: number;
  /** Weekday calls on a day the market was closed: not graded. */
  closed: number;
  /** Calls with no price data 10 days after their close: given up, not graded (not "market closed"). */
  expired: number;
  /** Flat calls: right when the move stayed inside the ticker's band. */
  flat: Rate;
  /** Mean (confidence - outcome)^2 over graded calls; 0 is perfect, 0.25 is a coin flip at 50%. */
  brier: number | null;
  buckets: Bucket[];
  /** What acting on each action returned: Buy/Add long, Sell/Trim/Avoid the drop avoided, Hold/Wait the move sat out. */
  byAction: { action: string; n: number; avgReturn: number }[];
  /** Calls waiting for their session to close, with when they can be graded. */
  pending: { id: string; ticker: string; date: string; horizon: "d" | "w"; phase: Phase; madeAt: string; direction: string; action: string; confidence: number; gradesAfter: string; gradeDate: string; closesAt: string }[];
  recent: Call[];
  /** Cumulative % return of following every call of the category vs holding the same tickers (before costs); none for weekly (overlapping weeks don't compound). */
  equity: { date: string; ai: number; hold: number }[];
  byTicker: { ticker: string; n: number; hits: number; avgReturn: number }[];
}

export interface TrackStats extends CategoryStats {
  /** Daily calls by when they were made (all calls pooled; `categories` has the full records). */
  byPhase: { pre: Rate; mid: Rate };
  byHorizon: { d: Rate; w: Rate };
  /** One full record per kind of call: before market, mid-day, weekly. The fields above are all of them pooled. */
  categories: Record<Category, CategoryStats>;
}

/** Return of acting on a call: long if up, short/avoid-gain if down, nothing if flat. */
export function strategyReturn(c: Call): number {
  const r = c.returnPct ?? 0;
  return c.direction === "up" ? r : c.direction === "down" ? -r : 0;
}

/** Being in the market: Buy, Add, Hold earn the move. Staying out: Sell, Trim, Avoid, Wait earn the drop avoided. */
const IN = new Set(["BUY", "ADD", "HOLD"]);
/** What the action earned, so positive always means it paid off (Wait before a 2% drop: +2). */
export function actionReturn(c: Call): number {
  const r = c.returnPct ?? 0;
  return IN.has(String(c.action).toUpperCase()) ? r : -r;
}

/** Wilson score interval at 90% (z = 1.645). */
export function rate(n: number, hits: number): Rate {
  if (!n) return { n, hits, rate: null, low: null, high: null };
  const z = 1.645;
  const p = hits / n;
  const d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return { n, hits, rate: p, low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}

export function equityCurve(calls: Call[], phase: Phase = "pre"): CategoryStats["equity"] {
  // One call per ticker and day: one phase only (mid-day calls start from a different price than before-market ones).
  const daily = calls.filter((c) => c.correct !== undefined && !c.noLiveBase && horizonOf(c) === "d" && phaseOf(c) === phase);
  const byDate = new Map<string, Call[]>();
  for (const c of daily) byDate.set(c.date, [...(byDate.get(c.date) ?? []), c]);
  let ai = 1;
  let hold = 1;
  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, cs]) => {
      // Equal weight across that day's calls.
      ai *= 1 + cs.reduce((s, c) => s + strategyReturn(c), 0) / cs.length / 100;
      hold *= 1 + cs.reduce((s, c) => s + (c.returnPct ?? 0), 0) / cs.length / 100;
      return { date, ai: (ai - 1) * 100, hold: (hold - 1) * 100 };
    });
}

const RANGES: [string, number, number][] = [
  ["<60%", 0, 60],
  ["60-69%", 60, 70],
  ["70-79%", 70, 80],
  ["80%+", 80, 101],
];

/**
 * Rate over independent outcomes: calls on the same ticker, horizon and graded session share one
 * outcome (the before-market and mid-day calls on one day), so each such group counts once, with the
 * share of its calls that were right. Exported for tests.
 */
export function rateByDay(cs: Call[]): Rate & { base: number | null } {
  const groups = new Map<string, Call[]>();
  for (const c of cs) {
    const k = `${c.ticker}|${horizonOf(c)}|${gradeDateOf(c)}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  const g = [...groups.values()];
  const share = (xs: Call[], f: (c: Call) => boolean) => xs.filter(f).length / xs.length;
  const hits = g.reduce((s, xs) => s + share(xs, (c) => !!c.correct), 0);
  const up = g.reduce((s, xs) => s + share(xs, (c) => (c.returnPct ?? 0) > 0), 0);
  const r = rate(g.length, hits);
  return { ...r, hits: Number(hits.toFixed(2)), base: g.length ? up / g.length : null };
}

/** Adds the "follow the morning move" baseline to a mid-day record (over the same counted up/down calls as its rate). */
function withFollow(st: CategoryStats, calls: Call[]): CategoryStats {
  const counted = calls.filter((c) => c.correct !== undefined && !c.noLiveBase && c.direction !== "flat");
  const followBase = followBaseRate(counted);
  return { ...st, direction: { ...st.direction, followBase, followSkill: st.direction.rate != null && followBase != null ? st.direction.rate - followBase : null } };
}

/** The record of one set of calls (all of them, or one category). */
function statsFor(calls: Call[], equity: CategoryStats["equity"]): CategoryStats {
  // Counted: graded right or wrong, with a clean starting price.
  const graded = calls.filter((c) => c.correct !== undefined && !c.noLiveBase);
  const hits = (cs: Call[]) => cs.filter((c) => c.correct).length;
  const directional = graded.filter((c) => c.direction !== "flat");
  const flat = graded.filter((c) => c.direction === "flat");
  const dir = rateByDay(directional);
  const buckets = RANGES.map(([label, lo, hi]) => {
    const b = graded.filter((c) => c.confidence >= lo && c.confidence < hi);
    return { label, n: b.length, hits: hits(b), avgConfidence: b.length ? b.reduce((s, c) => s + c.confidence, 0) / b.length : 0 };
  });
  const actions = [...new Set(graded.map((c) => String(c.action).toUpperCase()))];
  const pending = calls
    .filter((c) => c.correct === undefined && !c.gradedAt)
    .map((c) => ({ id: c.id, ticker: c.ticker, date: c.date, horizon: horizonOf(c), phase: phaseOf(c), madeAt: c.madeAt, direction: c.direction, action: c.action, confidence: c.confidence, gradesAfter: gradesAfter(c), gradeDate: gradeDateOf(c), closesAt: closeUtc(gradeDateOf(c), gradeTz(c.ticker, c.proxy)).toISOString() }))
    .sort((a, b) => a.gradesAfter.localeCompare(b.gradesAfter));
  const shown = calls.filter((c) => c.gradedAt);
  return {
    total: calls.length,
    graded: graded.length,
    hitRate: graded.length ? hits(graded) / graded.length : null,
    direction: { ...dir, skill: dir.rate != null && dir.base != null ? dir.rate - dir.base : null, noResult: calls.filter((c) => c.noResult).length, calls: directional.length },
    uncounted: calls.filter((c) => c.noLiveBase && c.gradedAt && !c.closed && !c.expired).length,
    closed: calls.filter((c) => c.closed).length,
    expired: calls.filter((c) => c.expired).length,
    flat: rate(flat.length, hits(flat)),
    brier: graded.length ? graded.reduce((s, c) => s + (c.confidence / 100 - (c.correct ? 1 : 0)) ** 2, 0) / graded.length : null,
    buckets,
    byAction: actions
      .map((action) => {
        const cs = graded.filter((c) => String(c.action).toUpperCase() === action);
        return { action, n: cs.length, avgReturn: cs.reduce((s, c) => s + actionReturn(c), 0) / cs.length };
      })
      .sort((a, b) => b.n - a.n),
    pending: pending.slice(0, 60),
    recent: shown.sort((a, b) => (b.gradedAt ?? "").localeCompare(a.gradedAt ?? "") || b.date.localeCompare(a.date)).slice(0, 40),
    equity,
    byTicker: [...new Set(graded.map((c) => c.ticker))]
      .map((ticker) => {
        const cs = graded.filter((c) => c.ticker === ticker);
        return { ticker, n: cs.length, hits: hits(cs), avgReturn: cs.reduce((s, c) => s + strategyReturn(c), 0) / cs.length };
      })
      .sort((a, b) => b.n - a.n)
      .slice(0, 20),
  };
}

/**
 * "Follow the morning move": the baseline a mid-day call has to beat. A call made during the session is
 * graded only on what is left of the day (`returnPct` from the price then), and most of the day's move has
 * happened by then, so "always up" is the wrong yardstick; copying the move so far is the cheap alternative.
 * Same ticker-day groups as `rateByDay`; calls with no starting move (or exactly 0) are left out.
 */
export function followBaseRate(cs: Call[]): number | null {
  const groups = new Map<string, Call[]>();
  for (const c of cs) {
    if (c.baseChg == null || c.baseChg === 0 || c.returnPct == null) continue;
    const k = `${c.ticker}|${horizonOf(c)}|${gradeDateOf(c)}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  if (!groups.size) return null;
  const hit = (c: Call) => (c.baseChg! > 0 ? c.returnPct! > 0 : c.returnPct! < 0);
  let sum = 0;
  for (const xs of groups.values()) sum += xs.filter(hit).length / xs.length;
  return sum / groups.size;
}

export function computeStats(calls: Call[]): TrackStats {
  const graded = calls.filter((c) => c.correct !== undefined && !c.noLiveBase);
  const daily = graded.filter((c) => horizonOf(c) === "d");
  const of = (cs: Call[]) => rate(cs.length, cs.filter((c) => c.correct).length);
  const inCategory = (k: Category) => calls.filter((c) => categoryOf(c) === k);
  return {
    ...statsFor(calls, equityCurve(calls)),
    byHorizon: { d: of(daily), w: of(graded.filter((c) => horizonOf(c) === "w")) },
    byPhase: { pre: of(daily.filter((c) => phaseOf(c) === "pre")), mid: of(daily.filter((c) => phaseOf(c) === "mid")) },
    categories: {
      pre: statsFor(inCategory("pre"), equityCurve(calls, "pre")),
      mid: withFollow(statsFor(inCategory("mid"), equityCurve(calls, "mid")), inCategory("mid")),
      week: statsFor(inCategory("week"), []),
    },
  };
}

/** The calls of one World market (Japan, Europe, oil...): those on a ticker its group predicts. */
export function callsInMarket(calls: Call[], market: keyof typeof WORLD_MARKETS): Call[] {
  const tickers = new Set(WORLD_GROUPS.filter((g) => g.id === WORLD_MARKETS[market]).flatMap((g) => g.tickers.map((t) => t.toUpperCase())));
  return calls.filter((c) => tickers.has(c.ticker.toUpperCase()));
}

/** A confidence band needs this many graded calls before its record moves the shown confidence. */
export const CALIBRATE_MIN = 20;

/**
 * Confidence pulled toward what really happened: once the AI's calls at this level have a record
 * (20+ graded), the shown number moves toward that hit rate, more as the record grows
 * (weight n / (n + 20)). Below that, the AI's own number stands.
 */
export function calibrate(confidence: number, stats: Pick<TrackStats, "buckets">): { confidence: number; record: { n: number; hits: number } | null } {
  const b = stats.buckets.find((x, i) => confidence >= RANGES[i][1] && confidence < RANGES[i][2]);
  if (!b || !b.n) return { confidence, record: null };
  const record = { n: b.n, hits: b.hits };
  if (b.n < CALIBRATE_MIN) return { confidence, record };
  const shift = ((b.hits / b.n) * 100 - b.avgConfidence) * (b.n / (b.n + CALIBRATE_MIN));
  return { confidence: Math.round(Math.min(95, Math.max(5, confidence + shift))), record };
}

const pct = (x: number | null) => (x == null ? "n/a" : `${(x * 100).toFixed(0)}%`);

/** The record fed back into the prompt, so each run can learn from the last ones. */
export function trackRecordText(stats: TrackStats): string {
  if (stats.graded < 5) return `Not enough graded calls yet (${stats.graded}). Default to moderate confidence (55-70).`;
  const d = stats.direction;
  const lines = [`${stats.graded} graded calls.`];
  if (d.noResult) lines.push(`${d.noResult} up/down calls moved less than the ticker's usual range and were not counted.`);
  if (d.n) lines.push(`Up/down calls: right ${pct(d.rate)} (${d.calls} calls over ${d.n} independent ticker-days, likely range ${pct(d.low)}-${pct(d.high)}); "always up" would have been right ${pct(d.base)}, so your edge is ${d.skill == null ? "n/a" : `${d.skill >= 0 ? "+" : ""}${(d.skill * 100).toFixed(0)} pts`}.`);
  if (stats.flat.n) lines.push(`Flat calls: right ${pct(stats.flat.rate)} (n=${stats.flat.n}).`);
  for (const b of stats.buckets) if (b.n) lines.push(`When you said ${b.label} (avg ${b.avgConfidence.toFixed(0)}): right ${pct(b.hits / b.n)} (n=${b.n}).`);
  const h = stats.byHorizon;
  if (h.d.n && h.w.n) lines.push(`Today calls right ${pct(h.d.rate)} (n=${h.d.n}); this-week calls right ${pct(h.w.rate)} (n=${h.w.n}).`);
  const names: Record<Category, string> = { pre: "Before-market daily calls", mid: "Mid-day daily calls (measured from the price at the time)", week: "Weekly calls" };
  for (const k of CATEGORIES) {
    const c = stats.categories?.[k]?.direction;
    if (c?.n) lines.push(`${names[k]}: right ${pct(c.rate)} (${c.n} ticker-days, likely range ${pct(c.low)}-${pct(c.high)}); "always up" ${pct(c.base)}, edge ${c.skill == null ? "n/a" : `${c.skill >= 0 ? "+" : ""}${(c.skill * 100).toFixed(0)} pts`}${k === "mid" && c.followBase != null ? `; "follow the morning move" (call the way the price had moved when you called) would have been right ${pct(c.followBase)}, so you beat copying the morning by ${c.followSkill == null ? "n/a" : `${c.followSkill >= 0 ? "+" : ""}${(c.followSkill * 100).toFixed(0)} pts`}` : ""}.`);
  }
  const act = stats.byAction.filter((a) => a.n >= 3).map((a) => `${a.action} ${a.avgReturn >= 0 ? "+" : ""}${a.avgReturn.toFixed(2)}% avg (n=${a.n})`);
  if (act.length) lines.push(`Average result of each action: ${act.join("; ")}.`);
  const tick = stats.byTicker.filter((t) => t.n >= 3).slice(0, 8).map((t) => `${t.ticker} ${t.hits}/${t.n}`);
  if (tick.length) lines.push(`Per ticker (right/graded): ${tick.join(", ")}.`);
  lines.push("Use this: lower confidence where your record at that level or on that ticker is weak, raise it only where the record is strong and the sample is large. If you have no edge over \"always up\", say so in the rationale.");
  return lines.join("\n");
}

/** Track records of the shared sections (calls on market groups, graded like personal ones). */
export const SHARED_CALLS: Record<"world" | "us" | "vn", string> = { world: "calls:world", us: "calls:us", vn: "calls:vn" };

/**
 * An action that contradicts its call's direction is replaced: "up" with Sell/Trim/Avoid becomes
 * Hold, "down" with Buy/Add becomes Wait, and "down" with Hold becomes Wait unless the investor holds
 * positions (then holding through an expected dip is a real choice). The prompt asks for this too.
 */
export function alignAction(direction: Direction, action: Action, hasPositions = false): Action {
  if (direction === "up" && (action === "SELL" || action === "TRIM" || action === "AVOID")) return "HOLD";
  if (direction === "down" && (action === "BUY" || action === "ADD")) return "WAIT";
  if (direction === "down" && action === "HOLD" && !hasPositions) return "WAIT";
  return action;
}
