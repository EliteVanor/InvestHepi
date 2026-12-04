/**
 * Track record by kind of call (owner, Dec 4 2026): before market, mid-day and weekly calls each get their own
 * record, with their own "always up" baseline, in every section; World can narrow to one of its six markets.
 *  - categoryOf: weekly ids are "week", :m / phase mid are "mid", everything else (also calls from before v18) "pre";
 *  - each category's hit rate, range, baseline, skill, uncounted, equity and prompt text come from its own calls
 *    (before market and mid-day calls on one ticker-day are NOT pooled inside a category);
 *  - the pooled "all" figures are unchanged and the categories add up to them;
 *  - callsInMarket and /api/track?market=: one World market's calls, and a 400 for a bad market or a non-World section.
 * No network. `npx tsx scripts/v19/track-categories.ts`
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-11-23T01:00:00Z");
process.env.VERCEL = "1";
delete process.env.KV_REST_API_URL;
delete process.env.APP_PASSWORD;
delete process.env.AUTH_SECRET;

(async () => {
  const TR = await import("../../src/lib/track");
  type Call = import("../../src/lib/types").Call;
  const mk = (id: string, date: string, ticker: string, direction: Call["direction"], returnPct: number, correct: boolean, extra: Partial<Call> = {}): Call => ({
    id, date, madeAt: `${date}T01:00:00Z`, interest: "x", ticker, direction, confidence: 70, action: direction === "up" ? "BUY" : "WAIT", provider: "groq", returnPct, correct, band: 0.3, gradedAt: `${date}T23:00:00Z`, ...extra,
  });
  const calls: Call[] = [
    mk("2026-11-16:^GSPC:d", "2026-11-16", "^GSPC", "up", 1.0, true, { phase: "pre" }),
    mk("2026-11-17:^GSPC:d", "2026-11-17", "^GSPC", "up", -1.0, false, { phase: "pre" }),
    mk("2026-11-18:^GSPC:d", "2026-11-18", "^GSPC", "down", -0.8, true), // before v18: no phase
    mk("2026-11-16:^GSPC:m", "2026-11-16", "^GSPC", "up", -0.3, false, { phase: "mid", baseChg: 0.2 }),
    mk("2026-11-17:^GSPC:m", "2026-11-17", "^GSPC", "down", -0.5, true, { phase: "mid", baseChg: -0.1 }),
    mk("2026-11-16:^GSPC:w", "2026-11-16", "^GSPC", "up", 2.0, true, { phase: "pre", endDate: "2026-11-20" }),
    mk("2026-11-18:^N225:m", "2026-11-18", "^N225", "up", 0.4, true, { phase: "mid", noLiveBase: true }),
  ];

  /* categoryOf */
  assert.deepEqual(calls.map(TR.categoryOf), ["pre", "pre", "pre", "mid", "mid", "week", "mid"], "weekly = week, :m or phase mid = mid, the rest (even without a phase) = pre");

  const s = TR.computeStats(calls);
  const { pre, mid, week } = s.categories;

  /* each category counts only its own calls, with its own baseline */
  assert.deepEqual([pre.total, mid.total, week.total], [3, 3, 1]);
  assert.equal(pre.total + mid.total + week.total, s.total, "the categories add up to the total");
  assert.deepEqual([pre.direction.n, pre.direction.hits], [3, 2], "before market: 2 of 3 days right");
  assert.equal(pre.direction.base?.toFixed(3), "0.333", "its own always-up baseline: up on 1 of 3 days");
  assert.deepEqual([mid.direction.n, mid.direction.hits], [2, 1], "mid-day: the same ticker-days are not pooled with before market");
  assert.equal(mid.direction.base, 0, "mid-day baseline from the mid-day moves only (both below zero)");
  assert.equal(mid.direction.skill, 0.5, "skill = hit rate - baseline");
  assert.deepEqual([week.direction.n, week.direction.hits, week.direction.base], [1, 1, 1], "weekly: one outcome");
  assert.equal(mid.uncounted, 1, "the no-live-price call is uncounted in mid-day");
  assert.equal(pre.uncounted + week.uncounted, 0, "and nowhere else");
  assert.equal(mid.graded, 2, "and left out of its rate");

  /* the pooled figures are what they were: a ticker-day with a before-market and a mid-day call counts once */
  assert.equal(s.direction.n, 4, "all: 3 daily ticker-days (2 shared by pre + mid) + the weekly one");
  assert.equal(s.byPhase.pre.n, 3);
  assert.equal(s.byPhase.mid.n, 2);
  assert.deepEqual([s.byHorizon.d.n, s.byHorizon.w.n], [5, 1]);
  assert.equal(s.total, 7);

  /* equity: before market and mid-day each have a curve, weekly none, the pooled one is before market's */
  assert.equal(pre.equity.length, 3);
  assert.equal(mid.equity.length, 2, "the uncounted call has no curve point");
  assert.equal(week.equity.length, 0, "weekly weeks overlap: no curve");
  assert.deepEqual(s.equity, pre.equity, "the pooled curve stays before market only");

  /* pending and recent are per category */
  const pend = TR.computeStats([...calls, { ...calls[0], id: "2026-11-23:^GSPC:m", date: "2026-11-23", phase: "mid", correct: undefined, gradedAt: undefined, returnPct: undefined }]);
  assert.deepEqual([pend.categories.pre.pending.length, pend.categories.mid.pending.length, pend.categories.week.pending.length, pend.pending.length], [0, 1, 0, 1]);
  assert.ok(pre.recent.every((c) => TR.categoryOf(c) === "pre") && week.recent.every((c) => TR.categoryOf(c) === "week"));

  /* the prompt gets each category's own record */
  const text = TR.trackRecordText(s);
  assert.match(text, /Before-market daily calls: right 67% \(3 ticker-days/);
  assert.match(text, /Mid-day daily calls \(measured from the price at the time\): right 50% \(2 ticker-days/);
  assert.match(text, /Weekly calls: right 100% \(1 ticker-days/);
  assert.match(text, /"always up" 0%, edge \+50 pts/);

  /* one World market */
  const jp = TR.callsInMarket(calls, "jp");
  const wus = TR.callsInMarket(calls, "wus");
  assert.deepEqual([jp.map((c) => c.ticker), wus.length], [["^N225"], 6], "Japan = ^N225, US stocks = ^GSPC");
  assert.equal(TR.callsInMarket(calls, "eu").length, 0);

  /* the route */
  const { setJSON } = await import("../../src/lib/store");
  await setJSON("calls:world", calls);
  const { GET } = await import("../../src/app/api/track/route");
  const get = async (q: string) => GET(new Request(`http://x/api/track?${q}`));
  const ok = await get("section=world");
  assert.equal(ok.status, 200);
  assert.equal(((await ok.json()) as { categories: { pre: { total: number } } }).categories.pre.total, 3);
  const mkt = (await (await get("section=world&market=jp")).json()) as { total: number; categories: { mid: { total: number } } };
  assert.deepEqual([mkt.total, mkt.categories.mid.total], [1, 1], "?market=jp: only the Japan call");
  assert.equal((await get("section=world&market=nope")).status, 400, "unknown market");
  assert.equal((await get("section=us&market=jp")).status, 400, "market only applies to World");
  assert.equal((await get("market=jp")).status, 400, "nor to My Interests");

  console.log("TRACK CATEGORIES OK");
})();
