/** V_33 "Make my own call first": what is hidden, for how long, and that a pick is judged by the same rule as the AI's call. */
import assert from "node:assert/strict";
import { isOwnCalls } from "../../src/lib/ls-shape";
import { NO_OWN, OWN_KEEP_MS, addPick, askFirst, ownCallId } from "../../src/lib/own-calls";
import { judge } from "../../src/lib/track-view";
import type { Outlook } from "../../src/lib/types";

const now = Date.parse("2026-12-21T12:00:00Z");
const o = (x: Partial<Outlook> = {}) => ({ ticker: "^GSPC", interest: "US", direction: "up", horizon: "today", phase: "pre", gradeDate: "2026-12-21", gradesAt: "2026-12-21T21:00:00Z", ...x }) as Outlook;
assert.equal(ownCallId(o()), "2026-12-21:^GSPC:d", "the track record's own id");
assert.equal(ownCallId(o({ phase: "mid" })), "2026-12-21:^GSPC:m");
assert.equal(ownCallId(o({ horizon: "this week" })), null, "weekly calls are always shown");
assert.equal(ownCallId(o({ gradeDate: undefined })), null);

const on = { ...NO_OWN, on: true };
assert.equal(askFirst(o(), NO_OWN, now), false, "off unless the reader turns it on");
assert.equal(askFirst(o(), on, now), true);
assert.equal(askFirst(o(), on, Date.parse("2026-12-21T21:00:00Z")), false, "after the close there is nothing left to guess");
assert.equal(askFirst(o({ gradesAt: undefined }), on, now), false);
const one = addPick(on, "2026-12-21:^GSPC:d", "down", now);
assert.equal(askFirst(o(), one, now), false);
assert.equal(askFirst(o({ phase: "mid" }), one, now), true, "the mid-day call is a new question");
assert.equal(addPick(one, "2026-12-21:^GSPC:d", "up", now + 1).picks["2026-12-21:^GSPC:d"].d, "down", "the first pick counts: the AI's call was on screen after it");
assert.deepEqual(Object.keys(addPick(one, "x", "flat", now + OWN_KEEP_MS).picks), ["x"], "old picks go");
assert.deepEqual(NO_OWN, { on: false, picks: {} }, "nothing is changed in place");

assert.ok(isOwnCalls(one) && isOwnCalls(NO_OWN));
for (const bad of [null, {}, { on: 1, picks: {} }, { on: true, picks: { a: "up" } }, { on: true, picks: { a: { d: "sideways", at: "2026-12-21" } } }, { on: true, picks: { a: { d: "up", at: "soon" } } }]) assert.ok(!isOwnCalls(bad), JSON.stringify(bad));

// One rule for both: a small move is no result for up/down and right for flat.
assert.deepEqual([judge("up", 1, 0.5), judge("up", -1, 0.5), judge("up", 0.2, 0.5), judge("down", -1, 0.5), judge("down", -0.2, 0.5), judge("flat", 0.2, 0.5), judge("flat", 1, 0.5)], [true, false, null, true, null, true, false]);
assert.deepEqual([judge("up", 0.5, 0.5), judge("flat", 0.5, 0.5)], [true, false], "exactly on the band counts as a move");
console.log("OWN CALLS OK");
