/**
 * Mid-day baseline "follow the morning move" (owner, Dec 4 2026). A mid-day call is graded on the rest of the day
 * from the price at the call (`returnPct`), and most of the day's move has happened by then, so "always up" is the
 * wrong yardstick: production World mid-day calls pointed the morning's way on 38 of 41 calls. The baseline calls
 * every counted ticker-day the way `baseChg` (the move since the previous close at the call) pointed, and is right
 * when the rest of the day went the same way. Only the mid-day record carries it; the prompt text names it.
 * No network. `npx tsx scripts/v19/track-follow-baseline.ts`
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-11-23T01:00:00Z");
process.env.VERCEL = "1";

(async () => {
  const TR = await import("../../src/lib/track");
  type Call = import("../../src/lib/types").Call;
  const mid = (date: string, ticker: string, direction: Call["direction"], baseChg: number | undefined, returnPct: number, correct: boolean | undefined, extra: Partial<Call> = {}): Call => ({
    id: `${date}:${ticker}:m`, date, madeAt: `${date}T05:00:00Z`, interest: "x", ticker, direction, confidence: 65, action: direction === "up" ? "BUY" : "WAIT", provider: "groq", phase: "mid", returnPct, correct, band: 0.3, gradedAt: `${date}T23:00:00Z`, ...(baseChg != null ? { baseChg } : {}), ...extra,
  });
  const calls: Call[] = [
    mid("2026-11-16", "^GSPC", "up", 1.0, 0.5, true), // morning up, rest up: follow right, model right
    mid("2026-11-17", "^GSPC", "up", 1.0, -0.5, false), // morning up, rest down: follow wrong, model wrong
    mid("2026-11-18", "^GSPC", "up", -0.8, -0.4, false), // morning down, rest down: follow right, model (against the morning) wrong
    mid("2026-11-19", "^GSPC", "up", 0, 0.6, true), // no starting move: left out of the baseline
    mid("2026-11-20", "^GSPC", "up", 0.9, 0.1, undefined, { noResult: true }), // inside the band: not counted anywhere
    mid("2026-11-20", "^N225", "up", 0.5, 0.7, true, { noLiveBase: true }), // no live price: not counted anywhere
    mid("2026-11-20", "^N225", "flat", 0.5, 0.1, true), // a flat call is not an up/down call
  ];

  assert.equal(TR.followBaseRate([calls[0]]), 1);
  assert.equal(TR.followBaseRate([calls[1]]), 0);
  assert.equal(TR.followBaseRate([]), null, "no calls: no baseline");
  assert.equal(TR.followBaseRate([calls[3]]), null, "a call with no starting move can't be followed");

  const s = TR.computeStats(calls);
  const m = s.categories.mid.direction;
  assert.equal(m.n, 4, "four counted up/down ticker-days (the no-result, no-live-price and flat calls are out)");
  assert.equal(m.rate, 0.5, "the model: right on d1 and d4");
  assert.equal(m.followBase?.toFixed(4), "0.6667", "follow the morning: right on d1 and d3, wrong on d2, d4 has no starting move");
  assert.equal(m.followSkill?.toFixed(4), "-0.1667", "skill vs following = rate - baseline");

  // Only the mid-day record carries it.
  assert.equal(s.categories.pre.direction.followBase, undefined);
  assert.equal(s.categories.week.direction.followBase, undefined);
  assert.equal(s.direction.followBase, undefined, "nor the pooled one");

  // A model that always copies the morning has exactly the baseline's record (skill 0).
  const copy = TR.computeStats([
    mid("2026-11-16", "^GSPC", "up", 1.0, 0.5, true),
    mid("2026-11-17", "^GSPC", "down", -1.0, 0.5, false),
    mid("2026-11-18", "^GSPC", "up", 0.4, -0.5, false),
  ]).categories.mid.direction;
  assert.equal(copy.followBase?.toFixed(4), (copy.rate ?? -1).toFixed(4), "copying the morning scores the baseline");
  assert.equal(copy.followSkill?.toFixed(4), "0.0000");

  // No starting move anywhere: no baseline, no skill.
  const none = TR.computeStats([mid("2026-11-16", "^GSPC", "up", undefined, 0.5, true)]).categories.mid.direction;
  assert.deepEqual([none.followBase, none.followSkill], [null, null]);

  // The prompt says it.
  assert.match(TR.trackRecordText(s), /Mid-day daily calls[^\n]*"follow the morning move"[^\n]*right 67%, so you beat copying the morning by -17 pts/);
  assert.doesNotMatch(TR.trackRecordText(s), /Before-market daily calls[^\n]*follow the morning/);

  console.log("TRACK FOLLOW BASELINE OK");
})();
