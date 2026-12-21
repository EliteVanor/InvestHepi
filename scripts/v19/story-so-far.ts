/**
 * V_27 "story so far": when a story's card is re-explained (new outlets joined, or it went stale), the new
 * card keeps what the old one said, newest first, at most EARLIER_MAX lines, so a reader who saw the
 * story this morning sees how it moved. The lines are translated with the card.
 * V_31: the model sees what the last card said and is told to lead with what is new; that line is not a
 * source, so a number that only stands there is still dropped.
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-12-20T09:00:00Z");

(async () => {
  const { carryEarlier, EARLIER_MAX } = await import("../../src/lib/stories/job");
  const { cardSlots } = await import("../../src/lib/translate");
  const base = { id: "s1", scope: "world", kind: "important" as const, lang: "en", outletsAtExplain: 3, title: "T", outlets: ["A"], why: "w", markets: [], world: "", past: null, concepts: [], memberIds: [] };
  const v = (at: string, what: string, earlier?: { at: string; what: string }[]) => ({ ...base, explainedAt: at, what, ...(earlier ? { earlier } : {}) });

  const v1 = v("2026-12-20T01:15:00Z", "Oil rose 2% after the OPEC meeting.");
  assert.equal(carryEarlier(v1, undefined).earlier, undefined, "a first card has no history");

  const v2 = carryEarlier(v("2026-12-20T08:10:00Z", "Oil gave back its gains as supply data came in."), v1);
  assert.deepEqual(v2.earlier, [{ at: v1.explainedAt, what: v1.what }], "the old line is kept with its time");

  const v3 = carryEarlier(v("2026-12-20T12:30:00Z", "Oil ended flat."), v2);
  assert.deepEqual(v3.earlier!.map((e) => e.at), ["2026-12-20T08:10:00Z", "2026-12-20T01:15:00Z"], "newest first");

  const v4 = carryEarlier(v("2026-12-20T21:20:00Z", "Oil fell 1% at the close."), v3);
  assert.equal(v4.earlier!.length, EARLIER_MAX, "capped, so translation cost stays bounded");
  assert.equal(v4.earlier![0].what, "Oil ended flat.");

  const same = carryEarlier(v("2026-12-20T22:00:00Z", " Oil fell 1% at the close. "), v4);
  assert.deepEqual(same.earlier, v4.earlier, "an unchanged line doesn't push the history");

  assert.equal(carryEarlier(v("2026-12-20T01:00:00Z", "older"), v2).earlier, undefined, "a card older than the stored one takes nothing");
  assert.equal(carryEarlier({ ...v("2026-12-20T23:00:00Z", "x"), id: "s2" }, v4).earlier, undefined, "only the same story");

  const slots = cardSlots(JSON.parse(JSON.stringify(v4)));
  for (const e of v4.earlier!) assert.ok(slots.some((s) => s.text === e.what), "earlier lines are translated with the card");

  // --- V_31: the prompt carries the last card's line, only on the story it belongs to
  const { storyBlock, buildExplainUser, EXPLAIN_RULES } = await import("../../src/lib/stories/explain-prompt");
  const story = (id: string) => ({ id, members: [{ id: `${id}m`, title: "Oil eases", source: "AP", link: "https://x", publishedAt: "2026-12-20T08:00:00Z" }], outlets: ["AP"], firstSeen: "", lastSeen: "", lang: "en" as const, kind: "important" as const });
  assert.ok(storyBlock(story("a"), 0, [], "Oil rose 2%.").includes("Last told readers: Oil rose 2%.\n[am] AP: Oil eases"));
  assert.ok(!storyBlock(story("a"), 0, []).includes("Last told"), "a new story has no such line");
  const user = buildExplainUser({ section: "world", lang: "en", now: new Date(), market: { quotes: [] }, calendar: [], covered: [], told: { b: "Oil rose 2%." } }, [story("a"), story("b")] as never, [[], []], "CTX");
  assert.equal(user.split("Last told readers:").length, 2);
  assert.ok(user.indexOf("Last told readers:") > user.indexOf("S2 ("), "on the second story");
  assert.ok(EXPLAIN_RULES.includes("Last told readers"), "the rules say what to do with it");

  console.log("STORY SO FAR OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
