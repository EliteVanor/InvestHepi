/** V_41: which section a visit opens on, decided before the first paint. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openFirst } from "../../src/components/shell/section-data";
import { landingTab, noteSignedIn, settledTab } from "../../src/components/shell/hooks";

const m = new Map<string, string>();
let accounts = true;
const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
g.document = { documentElement: { hasAttribute: () => accounts } };

assert.deepEqual(landingTab("en"), { tab: "world", guess: true }, "a first visit");
assert.deepEqual(landingTab("vi"), { tab: "vn", guess: true });
m.set("ih-tab", "us");
assert.deepEqual(landingTab("vi"), { tab: "us", guess: false }, "the one open last time");
m.set("ih-tab", "interests");
assert.deepEqual(landingTab("de"), { tab: "world", guess: true }, "a visitor has no interests");
noteSignedIn(true);
assert.deepEqual(landingTab("de"), { tab: "interests", guess: false }, "signed in here before");
noteSignedIn(false);
assert.equal(m.has("ih-in"), false);
m.set("ih-tab", "nonsense");
assert.equal(landingTab("en").tab, "world");
assert.equal(settledTab("world", true, "world", "en"), "interests", "signed in all along, on a device without the mark");
assert.equal(settledTab("us", true, "world", "en"), "us", "moved on already");
assert.equal(settledTab("world", true, null, "en"), "world", "chosen, not guessed");
assert.equal(settledTab("interests", false, null, "vi"), "vn", "signed out since");
assert.equal(settledTab("us", false, null, "vi"), "us");
accounts = false;
assert.deepEqual(landingTab("en"), { tab: "interests", guess: false }, "a private copy has one reader, who has interests");
g.localStorage = undefined;
assert.equal(landingTab("en").tab, "interests", "no storage at all");
assert.match(readFileSync("src/app/layout.tsx", "utf8"), /data-accounts/);

/* the open section is asked for first, and the others are not forgotten */
const all = (["interests", "world", "us", "vn"] as const).flatMap((section) => (["digest", "news", "predictions"] as const).map((kind) => ({ kind, section })));
const start = openFirst(all, "world", { holding: false, tabKnown: false });
assert.ok(start.hold && start.now.length === 3 && start.now.every((l) => l.section === "world"));
assert.deepEqual(openFirst(all.filter((l) => l.section !== "world"), "us", { holding: true, tabKnown: false }).now.map((l) => l.section), ["us", "us", "us"], "a tab opened while they wait does not wait");
assert.equal(openFirst(all.filter((l) => l.section !== "world"), "world", { holding: false, tabKnown: true }).now.length, 9, "then the rest");
assert.equal(openFirst([], "world", { holding: false, tabKnown: true }).hold, false);
console.log("LANDING OK");
