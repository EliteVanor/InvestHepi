/**
 * V_56: the opening hours of every exchange, to the minute, in winter and in summer. The table is written in UTC from each exchange's own
 * hours, not from the code: with Shanghai or Mumbai a minute (or an hour) off, every other test still passed. The minute of the open, the minute
 * before the close and the lunch break decide what a price is called, which day a call is graded on and when the page asks again.
 */
import assert from "node:assert/strict";
import { closeUtc, dailyTarget, openUtc, sessionClosed, calendarKey } from "../../src/lib/markets";
import { isStale, liveHours, sessionState } from "../../src/lib/quote-view";

const WINTER = "2026-11-17", SUMMER = "2026-07-07"; // Tuesdays on which every one of them trades
/** symbol, open and close in UTC in winter, the same in summer, lunch break in UTC (no exchange with one changes its clock). */
const HOURS: [string, string, string, string, string, [string, string]?][] = [
  ["SPY", "14:30", "21:00", "13:30", "20:00"],
  ["^GSPC", "14:30", "21:00", "13:30", "20:00"],
  ["^VNINDEX.VN", "02:00", "07:45", "02:00", "07:45", ["04:30", "06:00"]],
  ["FPT.VN", "02:00", "07:45", "02:00", "07:45", ["04:30", "06:00"]],
  ["^N225", "00:00", "06:30", "00:00", "06:30", ["02:30", "03:30"]],
  ["^KS11", "00:00", "06:30", "00:00", "06:30"],
  ["^HSI", "01:30", "08:00", "01:30", "08:00", ["04:00", "05:00"]],
  ["000001.SS", "01:30", "07:00", "01:30", "07:00", ["03:30", "05:00"]],
  ["^NSEI", "03:45", "10:00", "03:45", "10:00"],
  ["^FTSE", "08:00", "16:30", "07:00", "15:30"],
  ["^GDAXI", "08:00", "16:30", "07:00", "15:30"],
  ["^FCHI", "08:00", "16:30", "07:00", "15:30"],
  ["^IBEX", "08:00", "16:30", "07:00", "15:30"],
];
const MIN = 60_000;
for (const [sym, wo, wc, so, sc, lunch] of HOURS)
  for (const [day, open, close] of [[WINTER, wo, wc], [SUMMER, so, sc]]) {
    const o = Date.parse(`${day}T${open}:00Z`), c = Date.parse(`${day}T${close}:00Z`), key = calendarKey(sym);
    const say = `${sym} ${day}`;
    assert.equal(openUtc(day, key).toISOString(), new Date(o).toISOString(), `${say} opens`);
    assert.equal(closeUtc(day, key).toISOString(), new Date(c).toISOString(), `${say} closes`);
    assert.deepEqual([o - MIN, o, c - MIN, c].map((t) => sessionState(sym, t)), ["pre", "open", "open", "after"], `${say}: the state at each edge`);
    // The day a call belongs to: today's session until its last minute, and "opened" from the first (the call then starts at the price of that moment).
    const target = (t: number) => (({ date, opened }) => [date === day, opened])(dailyTarget(t, sym));
    assert.deepEqual([target(o - MIN), target(o), target(c - MIN), target(c)], [[true, false], [true, true], [true, true], [false, false]], `${say}: which session a call is for`);
    // Closing prices settle for 15 minutes.
    assert.deepEqual([sessionClosed(day, key, c + 14 * MIN), sessionClosed(day, key, c + 15 * MIN)], [false, true], `${say}: settled`);
    if (lunch) {
      const [from, to] = lunch.map((t) => Date.parse(`${day}T${t}:00Z`));
      assert.deepEqual([from - MIN, from, to - MIN, to].map((t) => sessionState(sym, t)), ["open", "break", "break", "open"], `${say}: lunch`);
      const morning = { symbol: sym, intraday: true, asOf: from / 1000 - 60, session: day };
      assert.deepEqual([isStale(morning, to + 20 * MIN), isStale(morning, to + 21 * MIN)], [false, true], `${say}: the morning's price is old 20 minutes after lunch, not at once`);
    } else assert.equal(sessionState(sym, (o + c) / 2), "open", `${say}: no lunch break`);
    // Stale after 20 minutes of an open session, counted from the open.
    const early = { symbol: sym, intraday: true, asOf: o / 1000 - 3600, session: day };
    assert.deepEqual([isStale(early, o + 20 * MIN), isStale(early, o + 21 * MIN)], [false, true], `${say}: stale`);
  }

/* ---- currencies and futures: Sunday evening to Friday 17:00 New York, futures with an hour's pause; when the page asks every minute */
const at = (s: string) => Date.parse(`${s}Z`); // New York is UTC-5 here
const EDGES: [string, string, boolean][] = [
  ["EURUSD=X", "2026-11-15T21:59", false], ["EURUSD=X", "2026-11-15T22:00", true], // Sunday 17:00
  ["GC=F", "2026-11-15T22:59", false], ["GC=F", "2026-11-15T23:00", true], // Sunday 18:00
  ["GC=F", "2026-11-17T21:59", true], ["GC=F", "2026-11-17T22:00", false], ["GC=F", "2026-11-17T22:59", false], ["GC=F", "2026-11-17T23:00", true], // the daily pause
  ["EURUSD=X", "2026-11-17T22:30", true], // currencies have none
  ["EURUSD=X", "2026-11-20T21:59", true], ["EURUSD=X", "2026-11-20T22:00", false], // Friday 17:00
  ["GC=F", "2026-11-20T21:59", true], ["GC=F", "2026-11-20T23:30", false],
  ["EURUSD=X", "2026-11-21T15:00", false], ["GC=F", "2026-11-21T15:00", false], ["BTC-USD", "2026-11-21T15:00", true], // Saturday
];
for (const [sym, t, want] of EDGES) assert.equal(liveHours(sym, at(`${t}:00`)), want, `${sym} at ${t} UTC`);
console.log("MARKET HOURS OK");
