/**
 * V_56: the record that the prediction prompt and the track sheet read, on calls small enough to count by hand. Every sum here could be changed without
 * a test noticing: which confidence belongs to which line, the average gain of an action, the Brier score, and most lines of the text for the model.
 */
import assert from "node:assert/strict";
import * as T from "../../src/lib/track";
import type { Call } from "../../src/lib/types";

const call = (day: number, ticker: string, more: Partial<Call> & { kind?: "d" | "m" | "w" }): Call => {
  const { kind = "d", ...o } = more;
  return { id: `2026-11-${day}:${ticker}:${kind}`, date: `2026-11-${day}`, madeAt: "2026-11-01T00:00:00Z", interest: "x", ticker, direction: "up", action: "BUY", confidence: 70, provider: "p", gradedAt: "2026-11-30T00:00:00Z", ...(kind === "m" ? { phase: "mid" } : {}), ...o } as Call;
};
const up = (day: number, returnPct: number, confidence: number, o: Partial<Call> & { kind?: "d" | "m" | "w" } = {}) => call(day, "AAA", { returnPct, correct: returnPct > 0, confidence, ...o });

const calls = [
  up(10, 1, 59), up(11, 2, 60), up(12, -3, 69),
  up(13, 1, 70), up(16, -1, 79),
  up(17, 2, 80), up(18, 1, 100),
  call(10, "BBB", { direction: "down", action: "SELL", returnPct: -2, correct: true, confidence: 80 }),
  call(11, "BBB", { direction: "down", action: "SELL", returnPct: 1, correct: false, confidence: 70 }),
  call(12, "BBB", { direction: "flat", action: "HOLD", returnPct: 0.1, correct: true, confidence: 60 }),
  up(10, 0.5, 65, { kind: "m" }), // the same stock and day as the first call: half a day's outcome each
  up(12, 4, 75, { kind: "w", endDate: "2026-11-18" }),
  up(19, 0.1, 70, { correct: undefined, noResult: true }),
  up(20, 1, 70, { noLiveBase: true, kind: "m" }),
];
const s = T.computeStats(calls);
assert.deepEqual([s.total, s.graded, s.direction.calls, s.direction.n, s.direction.hits, s.direction.noResult, s.uncounted], [14, 12, 11, 10, 7, 1, 1]);
assert.equal(s.direction.base, 0.7, "up on 7 of 10 days");
assert.deepEqual(s.buckets.map((b) => [b.label, b.n, b.hits]), [["<60%", 1, 1], ["60-69%", 4, 3], ["70-79%", 4, 2], ["80%+", 3, 3]], "59, 60, 69, 70, 79, 80 and 100 each on their own side of the line");
const act = Object.fromEntries(s.byAction.map((a) => [a.action, [a.n, Number(a.avgReturn.toFixed(4))]]));
assert.deepEqual(act, { BUY: [9, Number((7.5 / 9).toFixed(4))], SELL: [2, 0.5], HOLD: [1, 0.1] });
const miss = [41, 40, 69, 30, 79, 20, 0, 20, 70, 40, 35, 25]; // how far each confidence was from what happened
assert.ok(Math.abs(s.brier! - miss.reduce((a, x) => a + (x / 100) ** 2, 0) / 12) < 1e-9, `Brier ${s.brier}`);
assert.deepEqual([s.byHorizon.d.n, s.byHorizon.w.n, s.categories.pre.graded, s.categories.mid.graded, s.categories.week.graded], [11, 1, 10, 1, 1], "calls, flat ones too");
assert.equal(s.categories.mid.uncounted, 1);

/* ---- the text for the model, line by line */
const text = T.trackRecordText(s).split("\n");
const has = (line: string) => assert.ok(text.some((l) => l.startsWith(line)), `${line}\n---\n${text.join("\n")}`);
has("12 graded calls.");
has("1 up/down calls moved less than");
has("Up/down calls: right 70% (11 calls over 10 independent ticker-days, likely range 44%-87%); \"always up\" would have been right 70%, so your edge is");
has("Flat calls: right 100% (n=1).");
has("When you said 60-69% (avg 64): right 75% (n=4).");
has("Today calls right 73% (n=11); this-week calls right 100% (n=1).");
has("Weekly calls: right 100% (1 ticker-days");
has("Average result of each action: BUY +0.83% avg (n=9).");
has("Per ticker (right/graded): AAA 7/9, BBB 2/3.");
const text1 = T.trackRecordText(T.computeStats(calls.filter((c) => !c.id.endsWith(":w"))));
assert.ok(!/this-week calls|Weekly calls/.test(text1), "no line about a kind of call without calls");

/* ---- a call that nothing could grade is looked up again after 6 hours once it is two days late, and given up after 10 days */
(async () => {
  const { getJSON, setJSON } = await import("../../src/lib/store");
  let asked = 0;
  globalThis.fetch = (async () => (asked++, new Response("", { status: 404 }))) as typeof fetch;
  const { clearPriceCaches } = await import("../../src/lib/chart");
  const { resetYahoo } = await import("../../src/lib/yahoo");
  await setJSON("calls:late", [call(16, "AAA", { gradedAt: undefined })]); // closes 21:00 UTC, over at 21:15
  const grade = async (iso: string) => {
    clearPriceCaches(), resetYahoo();
    asked = 0;
    const real = Date.now;
    Date.now = () => Date.parse(iso);
    await T.gradeCalls(new Date(iso), "calls:late").finally(() => void (Date.now = real));
    const [c] = (await getJSON<Call[]>("calls:late"))!;
    return [asked > 0, c.checkedAt ?? null, !!c.expired];
  };
  assert.deepEqual(await grade("2026-11-18T20:00:00Z"), [true, null, false], "47 hours after the close");
  assert.deepEqual(await grade("2026-11-18T22:00:00Z"), [true, "2026-11-18T22:00:00.000Z", false], "49 hours: from now on every 6 hours");
  assert.deepEqual(await grade("2026-11-19T03:59:00Z"), [false, "2026-11-18T22:00:00.000Z", false]);
  assert.deepEqual(await grade("2026-11-19T04:01:00Z"), [true, "2026-11-19T04:01:00.000Z", false]);
  assert.equal((await grade("2026-11-26T20:59:00Z"))[2], false, "not yet 10 days");
  assert.equal((await grade("2026-11-26T21:01:00Z"))[2], true, "10 days: given up, and never counted as wrong");
  assert.equal(T.computeStats((await getJSON<Call[]>("calls:late"))!).expired, 1);
  console.log("RECORD SUMS OK");
})().catch((e) => (console.error(e), process.exit(1)));
