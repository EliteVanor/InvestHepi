/** V_48: where each sentence of a card comes from, and what a card corrects of what it had said. */
import assert from "node:assert/strict";
import { placeCites, readMarks, sentencesOf, withoutMarks } from "../../src/lib/stories/cite";
import { citedText, citesOf, normalizeExplain } from "../../src/lib/stories/explain";
import { EXPLAIN_HINT, EXPLAIN_RULES } from "../../src/lib/stories/explain-prompt";
import { addFixes, changedFigure, type Correction, FIX_DAYS, layFixes, MOST_FIXES, MOST_ON_CARD, withFixes } from "../../src/lib/stories/fixes";
import { markOf, remember } from "../../src/lib/stories/seen";
import type { Story, StoryCard } from "../../src/lib/stories/types";
import { cardSlots } from "../../src/lib/translate";

// --- sentences ---
const joined = (t: string) => assert.equal(sentencesOf(t).join(""), t, "nothing is lost");
for (const [t, n] of [
  ["Oil rose. Gold fell.", 2],
  ["The U.S. Senate voted. It passed.", 2],
  ["Mr. Lee said so.", 1],
  ["Oil rose 4.3% to 71.20 dollars. Why? Nobody knows!", 3],
  ["油价上涨。黄金下跌。", 2],
  ["原油は上昇した。「驚いた」と述べた。", 2],
  ["VN-Index tăng 1.200 điểm. TP. Hồ Chí Minh hưởng lợi.", 2],
  ["Der Dax stieg z.B. um 2 Prozent. Danach fiel er.", 2],
  ["No stop at the end", 1],
  ["", 0],
] as const) {
  assert.equal(sentencesOf(t).length, n, t);
  joined(t);
}

// --- marks ---
const known = new Set(["1x9k2ab", "ab12cd", "zzzzzzz"]);
assert.deepEqual(readMarks("Oil rose 4% [1x9k2ab]. Gold fell. [ab12cd] Rates held [1x9k2ab][ab12cd].", known), [
  { text: "Oil rose 4%.", ids: ["1x9k2ab"] },
  { text: "Gold fell.", ids: ["ab12cd"] },
  { text: "Rates held.", ids: ["1x9k2ab", "ab12cd"] },
]);
assert.deepEqual(readMarks("Oil rose [1x9k2ab, ab12cd].", known)[0].ids, ["1x9k2ab", "ab12cd"]);
assert.equal(readMarks("Oil rose (id: 1x9k2ab).", known)[0].text, "Oil rose.");
assert.deepEqual(readMarks("油价上涨[1x9k2ab]。黄金下跌。[ab12cd]", known).map((s) => s.ids), [["1x9k2ab"], ["ab12cd"]]);
assert.equal(withoutMarks("The tax (tariff) and [sic] stay, G20 (2026) too.", known), "The tax (tariff) and [sic] stay, G20 (2026) too.");
assert.equal(withoutMarks("A made-up id leaves the text too [9qq8ww7].", known), "A made-up id leaves the text too.");

// --- a card's text ---
const m = (id: string, source: string, title: string, summary?: string) => ({ id, source, title, summary, link: `https://${id}.test/`, publishedAt: "2026-12-24T10:00:00Z" });
const story = { id: "s", members: [m("1x9k2ab", "Reuters", "Oil jumps 4.3% after OPEC cut"), m("ab12cd", "AP", "OPEC agrees cut of 1,700 barrels")] } as unknown as Story;
const hay = "Oil jumps 4.3% after OPEC cut\nOPEC agrees cut of 1,700 barrels\nWTI 71.20";
const c = citedText("Oil jumped 4.3% [9qq8ww7]. OPEC cut 1,700 barrels [1x9k2ab]. WTI stands at 71.20. Fuel may cost more [ab12cd]. Analysts see 15% more [ab12cd]. That would be the most since spring [ab12cd].", hay, story, known);
assert.equal(c.text, "Oil jumped 4.3%. OPEC cut 1,700 barrels. WTI stands at 71.20. Fuel may cost more.", "no mark is left, and an untraceable sentence goes with its source and with what follows it");
assert.deepEqual(c.ids, [["1x9k2ab"], ["ab12cd", "1x9k2ab"], [], ["ab12cd"]], "a made-up id is dropped; a figure points to the report that has it; the price data has no report");
assert.deepEqual(citedText("From another story [zzzzzzz].", hay, story, known).ids, [[]], "another story's report is no source");
const cites = citesOf(c.ids, [["ab12cd"]], story)!;
assert.deepEqual(cites.refs.map((r) => r.source), ["Reuters", "AP"], "numbered in the order they are met");
assert.deepEqual([cites.what, cites.why], [[[0], [0, 1], [], [1]], [[1]]]);
assert.equal(sentencesOf(c.text).length, cites.what.length, "the page finds the same sentences");
assert.equal(citesOf([[]], [], story), undefined);

// --- on the page ---
assert.deepEqual(placeCites("One. Two.", [[0], [1]]), [{ text: "One. ", refs: [0] }, { text: "Two.", refs: [1] }]);
assert.deepEqual(placeCites("Một câu dài hơn.", [[1], [0]]), [{ text: "Một câu dài hơn.", refs: [0, 1] }], "a translation with another number of sentences: all at the end");
assert.deepEqual(placeCites("One.", [[]]), [{ text: "One.", refs: [] }]);
assert.ok(EXPLAIN_RULES.includes("end each sentence with the [id]") && EXPLAIN_HINT.includes("correction"));

// --- corrections: figures ---
const text = (what: string, why = "") => ({ what, why });
assert.deepEqual(changedFigure(text("A bus crash in Peru killed 15 people."), text("A bus crash in Peru killed 12 people.")), { was: "Peru killed 15 people", now: "Peru killed 12 people" });
assert.equal(changedFigure(text("A bus crash in Peru killed 12 people."), text("A bus crash in Peru killed 12 people. Police hold the driver.")), null);
assert.equal(changedFigure(text("Oil rose 2% after the cut."), text("Oil rose 4% after the cut.")), null, "a market moves all day");
assert.equal(changedFigure(text("VN-Index giảm 13 điểm."), text("VN-Index giảm 26 điểm.")), null);
assert.equal(changedFigure(text("Fire killed 5 in Texas."), text("Fire killed 3 in Ohio.")), null);

const base = { id: "s", scope: "us", lang: "en", kind: "important", title: "Bus crash", what: "A bus crash in Peru killed 15 people.", why: "", markets: [], world: "", past: null, concepts: [], sourceIds: [], outlets: ["AP"], memberIds: [], explainedAt: "2026-12-24T08:00:00Z" } as unknown as StoryCard;
const next = { ...base, what: "A bus crash in Peru killed 12 people.", explainedAt: "2026-12-24T12:00:00Z" };
const one = withFixes(next, base);
assert.equal(one.fix?.by, "code");
assert.equal(one.card.fixes?.length, 1);
assert.equal(withFixes(next, base, "We said 12 people died; 15 did.").fix?.by, "ai", "the model's own words win");
assert.equal(withFixes(next, undefined, "x").fix, null, "a first card corrects nothing");
assert.equal(withFixes({ ...base }, base).fix, null, "the same version corrects nothing");
let card = one.card;
for (let i = 13; i < 20; i++) card = withFixes({ ...base, explainedAt: `2026-12-24T${i}:00:00Z` }, card, `n${i}`).card;
assert.equal(card.fixes?.length, MOST_ON_CARD);
assert.equal(card.fixes![0].text, "n19", "the newest first");
const slots = cardSlots(structuredClone(one.card)).map((s) => s.text);
assert.ok(slots.includes(one.fix!.was!) && slots.includes(one.fix!.now!), "translated with the card");

// --- the list, the owner's words, the reader's mark ---
const now = new Date("2026-12-25T00:00:00Z");
const entry = (at: string, over: Partial<Correction> = {}): Correction => ({ at, by: "person", section: "us", id: "s", title: "Bus crash", lang: "en", text: "It was 15.", ...over });
const list = addFixes([entry("2026-11-01T00:00:00Z"), entry("2026-12-20T00:00:00Z")], [entry("2026-12-24T20:00:00Z"), entry("2026-12-20T00:00:00Z", { text: "again" })], now);
assert.deepEqual(list.map((x) => x.text), ["It was 15.", "again"], `older than ${FIX_DAYS} days is gone, one entry once, newest first`);
assert.equal(addFixes(null, Array.from({ length: 300 }, (_, i) => entry(`2026-12-24T${String(i % 24).padStart(2, "0")}:00:00Z`, { id: `s${i}` })), now).length, MOST_FIXES);
const laid = layFixes([one.card, { ...base, id: "other" }], "us", list);
assert.equal(laid[0].fixes![0].by, "person");
assert.equal(laid[1].fixes, undefined);
const cards = [base];
assert.equal(layFixes(cards, "world", list), cards, "another section's correction is not this card's");
assert.equal(layFixes(cards, "us", null), cards);
assert.equal(layFixes([base], "us", [entry("2026-12-24T20:00:00Z", { by: "code" })])[0].fixes, undefined, "only the owner's are laid over: the others are on the card");

// The reader's own mark: they saw a version from before the correction, or not.
const read = remember({}, [base], now.getTime());
assert.equal(markOf(one.card, read), "corrected");
assert.equal(markOf(one.card, remember({}, [one.card], now.getTime())), null, "read since");
assert.equal(markOf(laid[0], remember({}, [one.card], now.getTime())), "corrected", "by hand, after the version they read");
assert.equal(markOf(laid[0], remember({}, [laid[0]], now.getTime())), null);
assert.equal(markOf(one.card, {}), "new");

assert.equal((normalizeExplain({ stories: [{ story: "1", correction: "null" }] }) as { stories: { correction?: string }[] }).stories[0].correction, undefined);
console.log("v48 evidence OK");
