/** V_49: the week's math: which week, from which close to which, what is missing, and how unusual it was. */
import assert from "node:assert/strict";
import { daysOf, lastWeek, mondayOf, weekAsked, weekMove, weeksLike } from "../../src/lib/week/math";
import { addDays, isWeekend } from "../../src/lib/markets";
import type { Row } from "../../src/lib/long/math";

assert.equal(mondayOf("2026-12-21"), "2026-12-21");
assert.equal(mondayOf("2026-12-27"), "2026-12-21", "Sunday ends the week");
assert.equal(mondayOf("2027-01-01"), "2026-12-28", "over the new year");
assert.deepEqual([daysOf("2026-12-28")[0], daysOf("2026-12-28")[6]], ["2026-12-28", "2027-01-03"]);
assert.equal(lastWeek("2026-12-25"), "2026-12-14", "on Friday the running week is not over");
assert.equal(lastWeek("2026-12-26"), "2026-12-21", "on Saturday it is");
assert.equal(lastWeek("2026-12-27"), "2026-12-21");
assert.equal(lastWeek("2026-12-28"), "2026-12-21");

const today = "2026-12-25";
assert.equal(weekAsked("2026-12-16", today), "2026-12-14", "any day opens its week");
assert.equal(weekAsked("2026-12-21", today), "2026-12-21", "the running week opens");
for (const bad of ["2026-12-28", "2027-06-01", "2025-01-06", "2026-02-30", "2026-13-01", "x", "", "2026-12-21x", "../../etc"]) assert.equal(weekAsked(bad, today), null, bad);

const trades = (shut: string[] = []) => (d: string) => !isWeekend(d) && !shut.includes(d);
const rows: Row[] = [["2025-12-18", 50], ["2026-12-10", 99], ["2026-12-11", 100], ["2026-12-14", 101], ["2026-12-15", 103], ["2026-12-17", 104], ["2026-12-18", 105], ["2026-12-21", 90]];
const m = weekMove(rows, "2026-12-14", trades(), "2026-12-24");
assert.equal(m.pct!.toFixed(6), "5.000000", "Friday to Friday");
assert.equal(m.last, "2026-12-18");
assert.deepEqual(m.missing, ["2026-12-16"], "a day without a close is named");
assert.equal(m.year!.toFixed(4), "110.0000");
// A closed day is not a missing one, and a day to come is neither.
const xmas = weekMove(rows, "2026-12-21", trades(["2026-12-25"]), "2026-12-22");
assert.deepEqual([xmas.missing, xmas.shut, xmas.last], [["2026-12-22"], ["2026-12-25"], "2026-12-21"]);
// No close in the week, or none before it: no number.
assert.equal(weekMove(rows, "2026-12-28", trades(), "2027-01-02").pct, undefined);
assert.equal(weekMove([["2026-12-14", 1], ["2026-12-18", 2]], "2026-12-14", trades(), "2026-12-18").pct, undefined);
assert.equal(weekMove([["2026-11-14", 1], ["2026-12-18", 2]], "2026-12-14", trades(), "2026-12-18").pct, undefined, "the close before is a month old");
assert.equal(weekMove([], "2026-12-14", trades(), "2026-12-18").pct, undefined);
// Tet: the exchange is closed all week.
const tet = daysOf("2026-02-16").slice(0, 5);
const closed = weekMove([["2026-02-13", 10], ["2026-02-23", 11]], "2026-02-16", trades(tet), "2026-03-01");
assert.deepEqual([closed.pct, closed.missing.length, closed.shut.length], [undefined, 0, 5]);
assert.equal(weekMove([["2026-02-13", 10], ["2026-02-23", 11]], "2026-02-23", trades(), "2026-02-23").pct!.toFixed(4), "10.0000", "the week after starts from the last close before the holiday");

// 60 weeks that each end 1% higher, one of them 5%.
const long: Row[] = [];
let v = 100;
for (let i = 60; i >= 0; i--) long.push([addDays("2026-12-18", -7 * i), (v *= i === 10 ? 1.05 : 1.01)]);
assert.deepEqual(weeksLike(long, "2026-12-14", 3), { k: 1, n: 52 });
assert.deepEqual(weeksLike(long, "2026-12-14", -3), { k: 1, n: 52 }, "up or down");
assert.deepEqual(weeksLike(long, "2026-12-14", 0.5), { k: 52, n: 52 });
assert.equal(weeksLike(long.slice(-20), "2026-12-14", 1), null, "too few weeks to say anything");
console.log("WEEK OK");
