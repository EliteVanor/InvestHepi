/** V_48: `/how` says what the code does. Every number and every rule it names is compared with the code, in all 8 languages. */
import assert from "node:assert/strict";
import { promises as fs } from "fs";
import { HOW, JOINS_READ } from "../../src/lib/how/words";
import { makeT } from "../../src/lib/i18n";
import { LANGUAGES } from "../../src/lib/languages";
import { untraceableNumbers } from "../../src/lib/stories/explain";
import { PAST_EVENTS } from "../../src/lib/stories/past";
import { FIX_DAYS } from "../../src/lib/stories/fixes";

(async () => {
  const flat = (x: unknown): string[] => (typeof x === "string" ? [x] : Object.values(x as object).flatMap(flat));
  const holes = (s: string[]) => s.map((x) => (x.match(/\{\w+\}/g) ?? []).sort().join());
  const known = new Set(["past", "simpler", "ask", "differ", "report", "date", "n", "bad", "month"]);
  for (const { code } of LANGUAGES) {
    const w = HOW[code];
    const all = flat(w);
    assert.ok(all.every((s) => s.trim()), code);
    assert.deepEqual(holes(all), holes(flat(HOW.en)), `${code}: the same blanks in the same places`);
    for (const h of all.join(" ").matchAll(/\{(\w+)\}/g)) assert.ok(known.has(h[1]), h[1]);
    assert.ok(!all.join(" ").includes("—"), `${code}: no long dash`);
    // The baseline has the name here that it has beside the rate.
    const quoted = w.recordNote.match(/(?<!\p{L})["“«„「'‘]\s?([^"”»“」'’]+?)\s?["”»“」'’]/u)![1];
    assert.ok(makeT(code)("track.alwaysUp").toLowerCase().includes(quoted.toLowerCase()), `${code}: "${quoted}" is called ${makeT(code)("track.alwaysUp")}`);
    for (const s of [w.fixCount, w.noFixes, w.fixesIntro]) assert.ok(s.includes(String(FIX_DAYS)), s);
  }
  // "Numbers from 0 to 9 and years are not checked", "a number has to stand in the reports or in the price data".
  assert.deepEqual(untraceableNumbers("9 firms in 2026, 12 more.", ""), ["12"]);
  assert.ok(PAST_EVENTS.length >= 80 && PAST_EVENTS.every((e) => /^https?:/.test(e.source)), "each past event has its source");
  assert.deepEqual([JOINS_READ.n, JOINS_READ.bad], [92, 12]);
  // The way to the page: every "How this is made" goes there.
  for (const f of ["src/components/stories.tsx", "src/app/s/[section]/[id]/page.tsx", "src/app/day/[section]/page.tsx"]) assert.ok((await fs.readFile(f, "utf8")).includes("/how?lang="), f);
  // "Three lines per section that open the page of the week."
  assert.equal((await import("../../src/lib/week/lines")).WEEK_LINES, 3);
  assert.match("/how", new RegExp((await fs.readFile("public/sw.js", "utf8")).match(/KEPT = \[\/(\^.*?\$)\//)![1].replace(/\\\//g, "/")), "it opens without a network");
  console.log("v48 how OK");
})();
