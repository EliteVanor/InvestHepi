/**
 * V_31: what the first screen downloads. The page carried all 8 language files and the past-event library
 * (page chunk 473 kB, 147 kB gzipped); now only English comes with it, the reader's language is one file of
 * its own, and the library loads with an open card. This walks the page's static imports and fails when a
 * heavy module is reachable again. Also: loading a language (once, one retry, never stuck on a failure) and
 * a sheet whose file can't be fetched.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { wordsScript } from "../../src/lib/head-script";
import { en } from "../../src/lib/i18n/en";
import { enMore } from "../../src/lib/i18n/en-more";
import { SRC, staticClosure } from "../imports";

const rel = (f: string) => path.relative(SRC, f);
const first = new Set([...staticClosure(path.join(SRC, "app/page.tsx"))].map(rel));
assert.ok(first.has("components/stories.tsx") && first.has("lib/i18n/en.ts") && first.has("lib/i18n/load.ts"), "the walk follows the page's imports");
// The server's English words stay hidden until the reader's language is set, and never for good.
const layout = readFileSync(path.join(SRC, "lib/head-script.ts"), "utf8");
assert.match(layout, /setAttribute\('data-words','wait'\);setTimeout\(/);
// V_47: after 5 s without the app the words show and the search line of My Interests stays away; once the app is here nothing comes back.
for (const [here, want] of [[false, "late"], [true, null]] as const) {
  const at = new Map<string, string>();
  const root = { setAttribute: (k: string, v: string) => void at.set(k, v), removeAttribute: (k: string) => void at.delete(k), hasAttribute: (k: string) => at.has(k) };
  let after = () => {};
  new Function("location", "document", "setTimeout", wordsScript)({ pathname: "/" }, { documentElement: root }, (fn: () => void) => void (after = fn));
  assert.equal(at.get("data-words"), "wait");
  if (here) root.removeAttribute("data-words");
  after();
  assert.equal(at.get("data-words") ?? null, want);
}
const core = readFileSync(path.join(SRC, "app/styles/1-core.css"), "utf8");
assert.ok(core.includes("[data-words] .ss-bar { display: none; }") && core.includes('[data-words="wait"] :is(.topbar nav'));
assert.match(readFileSync(path.join(SRC, "components/prefs.tsx"), "utf8"), /if \(ready\) document\.documentElement\.removeAttribute\("data-words"\)/);
const LATER = [
  ...["index", "vi", "zh", "ja", "ko", "es", "fr", "de"].map((f) => `lib/i18n/${f}.ts`),
  "lib/stories/past-events.ts",
  "components/catchup.tsx",
  "components/sheets/search.tsx",
  "components/sheets/settings.tsx",
  "components/sheets/ticker.tsx",
  "components/ask.tsx",
  "components/track.tsx",
  // V_34: the glossary and the check, after the page is up.
  ...["ids", "match", "all", "words", "page", "en", "vi", "zh", "ja", "ko", "es", "fr", "de"].map((f) => `lib/terms/${f}.ts`),
  "components/term-sheet.tsx",
  "components/quick-check.tsx",
  "components/quiz.tsx",
  "components/sections/closures.tsx",
  "lib/market-breaks.ts",
  "lib/i18n/en-more.ts",
  // V_35: the day's numbers.
  "components/day-card.tsx",
  "lib/vn-day-lines.ts",
  "lib/us-day-lines.ts",
  "lib/vn-events.ts",
  // V_37: the player with its list, the kept stories, and the cards only My Interests has.
  "components/player.tsx",
  "lib/play-queue.ts",
  "components/sheets/saved.tsx",
  "components/chart-card.tsx",
  "components/LiveChart.tsx",
  "components/portfolio.tsx",
  // V_38: the home market.
  "components/home-block.tsx",
  "lib/home-lines.ts",
  "lib/home-markets.ts",
  // V_46: everything under the stories, the sidebar of wide screens, and what only some readers see.
  "components/below.tsx",
  "components/predictions.tsx",
  "components/cards.tsx",
  "components/since.tsx",
  "components/setup.tsx",
  "components/calendar-labels.ts",
  "components/shell/sidebar.tsx",
  "components/next-update.tsx",
  "lib/timetable.ts",
  "components/sheets/sign-in.tsx",
  ...["strip", "headlines", "movers", "upnext", "events"].map((f) => `components/sections/${f}.tsx`),
];
assert.deepEqual(LATER.filter((f) => first.has(f)), [], "these load on demand, never with the first screen");
// V_58: notes for us are comments, not data: the web addresses behind the holiday tables were 1.5 kB of every page.
const code = (f: string) => readFileSync(path.join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
const addresses = [...first].flatMap((f) => (code(f).match(/https?:\/\/[^"`\s]{3,}/g) ?? []).map((a) => `${f} ${a}`));
assert.deepEqual(addresses, ["components/shell/chrome.tsx https://www.tradingview.com/"], "only addresses a reader can open");
assert.deepEqual([...first].filter((f) => /^lib\/(store|llm|translate|pipeline)/.test(f)), [], "no server code in the browser");

// The words of en-more.ts arrive later, so no first-screen file may use one (written out, or as the start of a built key).
const firstText = [...first].map((f) => readFileSync(path.join(SRC, f), "utf8")).join("\n");
const built = [...firstText.matchAll(/[`"']([a-z][A-Za-z0-9]*\.[A-Za-z0-9_.]*)(?:\$\{|["'] *\+)/g)].map((m) => m[1]);
const tooEarly = Object.keys(enMore).filter((k) => ['"', "'", "`"].some((q) => firstText.includes(q + k + q)) || built.some((p) => k.startsWith(p)));
assert.deepEqual(tooEarly, [], "move these keys from en-more.ts to en.ts");
assert.deepEqual(Object.keys(enMore).filter((k) => k in en), [], "each key lives in one of the two files");
const users = [...first].filter((f) => f !== "lib/i18n/en.ts").map((f) => readFileSync(path.join(SRC, f), "utf8")).join("\n");
const tooLate = Object.keys(en).filter((k) => !['"', "'", "`"].some((q) => users.includes(q + k + q)) && !built.some((p) => k.startsWith(p)));
assert.deepEqual(tooLate, [], "no part of the first screen uses these: move them to en-more.ts");

(async () => {
  const { loadDict, dictT, englishT } = await import("../../src/lib/i18n/load");
  const { makeT } = await import("../../src/lib/i18n");
  const { loadOr } = await import("../../src/components/on-demand");
  const vi = dictT(await loadDict("vi"));
  assert.equal(vi("story.more"), makeT("vi")("story.more"), "the loaded language says what the full set says");
  assert.notEqual(vi("story.more"), englishT("story.more"));
  assert.equal(dictT({})("story.more"), englishT("story.more"), "a missing key falls back to English");
  const later = "track.intro";
  assert.equal(englishT(later), later, "before the first sheet opens, its English words are not here");
  await loadOr(async () => () => null, () => null, 1);
  assert.equal(englishT(later), makeT("en")(later), "a part loaded on demand brings them");
  assert.equal(vi("story.outlets", { n: 3 }).includes("3"), true, "placeholders are filled");

  // A dropped connection: one retry, then a rejection (the page goes on in English), and the next try starts over.
  let tries = 0;
  const flaky = (failures: number) => ({ ko: async () => { if (++tries <= failures) throw new Error("ChunkLoadError"); return { "story.more": "더 보기" }; } });
  assert.equal((await loadDict("ko", flaky(1)))["story.more"], "더 보기", "the second try answers");
  assert.equal(tries, 2);
  await loadDict("ko", flaky(0));
  assert.equal(tries, 2, "a loaded language is not fetched again");
  tries = 0;
  const dead = { ja: async () => { tries++; throw new Error("ChunkLoadError"); } };
  await assert.rejects(loadDict("ja", dead));
  await assert.rejects(loadDict("ja", dead));
  assert.equal(tries, 4, "a failure is forgotten, so choosing the language again tries again");

  const Real = () => null;
  const Failed = () => null;
  let n = 0;
  assert.equal(await loadOr(async () => { if (++n === 1) throw new Error("ChunkLoadError"); return Real; }, Failed, 1), Real, "a sheet's file is tried twice");
  assert.equal(await loadOr(async () => { throw new Error("ChunkLoadError"); }, Failed, 1), Failed, "then the stand-in says so instead of the page crashing");
  console.log("FIRST LOAD OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
