/** V_33: the rule-based briefing shows today's stories as the outlets published them. No AI, nothing explained. */
import assert from "node:assert/strict";
import { clusterStories } from "../../src/lib/stories/cluster";
import { PLAIN_IMPORTANT, PLAIN_INTERESTING, PLAIN_LINKS, plainStories } from "../../src/lib/stories/plain";
import { clip, isPlain } from "../../src/lib/stories/view";
import type { Digest, NewsItem, Quote } from "../../src/lib/types";
import { fakeFetch, installClock, simEnv } from "../redis-sim";

installClock("2026-12-21T12:00:00Z");
simEnv();
let ai = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) ai++;
  return fakeFetch(input, init);
}) as typeof fetch;

const now = new Date("2026-12-21T12:00:00Z");
let n = 0;
const item = (source: string, title: string, minsAgo = 60): NewsItem => ({ id: `n${++n}`, source, title, link: `https://${source.toLowerCase()}.test/${n}`, publishedAt: new Date(now.getTime() - minsAgo * 60_000).toISOString() });
const quote = (symbol: string, name: string, changePct: number) => ({ symbol, name, price: 100, changePct }) as unknown as Quote;

const oil = ["Reuters", "AP", "BBC", "CNBC", "NPR"].map((s, i) => item(s, "OPEC agrees surprise oil output cut in January", 60 + i));
const other = [
  item("AP", "Senate passes budget bill after long night vote"),
  item("BBC", "Billion dollar merger approved by regulators in Brussels"),
  item("Reuters", "Scientists record new blue whale song in Indian Ocean"),
  // From a science feed: worth reading, and it names no market, though crude oil moved (V_56: no story here was of this kind, so the check below never ran).
  { ...item("Nature", "Bacteria that eat crude oil found in deep Arctic trench"), feedKind: "interesting" as const },
];
const stories = clusterStories([...oil, oil[0], ...other], null, now);
const macro = [quote("CL=F", "Crude oil", 3.9), quote("DX-Y.NYB", "US dollar", 0.4)];
const list = plainStories(stories, [quote("^GSPC", "S&P 500", -0.4)], macro);
const top = list.find((s) => s.title.startsWith("OPEC"))!;
assert.ok(top, "the story five outlets ran is there");
assert.equal(top.outlets.length, 5);
assert.equal(top.links.length, PLAIN_LINKS, "at most four links");
assert.equal(new Set(top.links.map((l) => l.source)).size, top.links.length, "one per outlet");
for (const l of top.links) assert.ok(oil.some((o) => o.link === l.link && o.title === l.title), "the outlet's own headline and address");
assert.deepEqual(top.symbols, ["CL=F"], "the market the headline names");
for (const s of list) assert.ok(!s.symbols.includes("DX-Y.NYB"), "'billion dollar' never names the dollar index");
assert.ok(list.filter((s) => s.kind === "important").length <= PLAIN_IMPORTANT && list.filter((s) => s.kind === "interesting").length <= PLAIN_INTERESTING);
assert.deepEqual(list.filter((x) => x.kind === "interesting").map((s) => s.symbols), [[]]);
assert.equal(list.at(-1)!.kind, "interesting", "after the important ones");
assert.deepEqual(plainStories([], [], []), [], "no news, no stories");

const d = (o: Partial<Digest>) => o as Digest;
assert.ok(isPlain(d({ provider: "rules", plainStories: list })));
assert.ok(!isPlain(d({ provider: "rules" })), "a copy built before V_33 keeps its old page");
assert.ok(!isPlain(d({ provider: "gemini:x", stories: [] })), "an AI briefing has none");

// clip: whole words, never longer than asked, and never half a character.
assert.equal(clip("short", 10), "short");
for (const s of ["a long headline that has to end somewhere sensible", "東京株式市場は大幅に上昇して取引を終えました", "🚀🚀🚀🚀🚀🚀🚀🚀"]) {
  const c = clip(s, 12);
  assert.ok([...c].length <= 13 && !/[\ud800-\udbff]$|^[\udc00-\udfff]/.test(c.replace(/…$/, "")), c);
}

(async () => {
  // The whole path: no stored briefing → the rule-based copy carries the stories, and no model ran.
  const { rulesVariant } = await import("../../src/lib/pipeline");
  const r = await rulesVariant("world", "en", async () => true);
  assert.ok(r?.plainStories?.length, "stories in the rule-based World briefing");
  assert.equal(r!.provider, "rules");
  assert.equal(r!.analysis.headline, r!.plainStories![0].title, "history and share text read the first story's title");
  for (const s of r!.plainStories!) assert.ok(r!.news.some((x) => x.id === s.headId), "each title is a headline of the briefing (so it can be translated)");
  assert.equal(ai, 0, "no AI call");
  console.log("PLAIN STORIES OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
