/** V_31: "New" / "Updated" marks from what this device has read, and links to one story. */
import assert from "node:assert/strict";
import { isStoriesSeen } from "../../src/lib/ls-shape";
import { readStoryLink, storyUrl } from "../../src/lib/stories/link";
import { SEEN_KEEP_MS, marksFor, markOf, remember } from "../../src/lib/stories/seen";

const T1 = "2026-12-21T01:00:00.000Z";
const T2 = "2026-12-21T07:00:00.000Z";
const T3 = "2026-12-21T13:00:00.000Z";
const card = (id: string, explainedAt: string, earlier?: { at: string; what: string }[]) => ({ id, explainedAt, earlier });

// A first visit marks nothing (everything would be new), and reading is per story and version.
assert.equal(markOf(card("a", T1), undefined), null);
const seen = remember({}, [card("a", T1), card("b", T1)], Date.parse(T1));
assert.deepEqual(seen, { a: T1, b: T1 });
assert.deepEqual(marksFor([card("a", T1), card("b", T2, [{ at: T1, what: "x" }]), card("c", T2)], seen), { b: "updated", c: "new" });
// Written again in the same words: `earlier` gained nothing since the version read, so it is not an update.
assert.equal(markOf(card("a", T2), seen), null);
assert.equal(markOf(card("a", T3, [{ at: "2026-12-20T20:00:00.000Z", what: "older than what was read" }]), seen), null);
// Two versions later: the line that changed is newer than the one read.
assert.equal(markOf(card("a", T3, [{ at: T2, what: "x" }, { at: T1, what: "y" }]), seen), "updated");
// Reading the new version clears it; old entries go.
assert.equal(markOf(card("b", T2, [{ at: T1, what: "x" }]), remember(seen, [card("b", T2)], Date.parse(T2))), null);
assert.deepEqual(remember(seen, [], Date.parse(T1) + SEEN_KEEP_MS), {}, "a week-old entry is dropped");

assert.ok(isStoriesSeen({ world: seen }) && isStoriesSeen({}));
for (const bad of [null, [], { world: 1 }, { world: { a: 1 } }]) assert.ok(!isStoriesSeen(bad), "a damaged value is ignored");

// Links: the app's address there and back, and nothing from outside gets through (the page's own link: story-page.ts).
for (const id of ["1a2b3c", "1a2b3c~4"]) assert.deepEqual(readStoryLink(new URL(storyUrl("https://x.test", "us", id, { pages: false })).search), { section: "us", id });
assert.equal(storyUrl("https://x.test", "interests", "abc", { pages: true }), "https://x.test/", "a personal card's link is the site, never the card");
for (const q of ["", "?s=us", "?story=a", "?s=interests&story=a", "?s=xx&story=a", "?s=us&story=%22%3E%3Cimg", `?s=us&story=${"a".repeat(65)}`]) assert.equal(readStoryLink(q), null, q);
console.log("STORY MARKS OK");
