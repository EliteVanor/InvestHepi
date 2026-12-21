/** V_33 "Ask about this story": the server reads the card itself, puts it first, and ignores one it does not have. */
import assert from "node:assert/strict";
import { askSystemPrompt, buildAskContext, storyFor } from "../../src/lib/ask";
import type { StoryCard } from "../../src/lib/stories/types";
import type { Digest, NewsItem } from "../../src/lib/types";
import { installClock, simEnv } from "../redis-sim";

installClock("2026-12-21T12:00:00Z");
simEnv();
process.env.APP_PASSWORD = "pw";

const news = Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, title: `Headline ${i}`, link: `https://a.test/${i}`, source: "AP", publishedAt: "2026-12-21T09:00:00Z" })) as NewsItem[];
const card = { id: "oil", scope: "world", kind: "important", lang: "en", explainedAt: "2026-12-21T09:00:00Z", outletsAtExplain: 2, title: "Oil jumps", outlets: ["AP"], what: "OPEC cut output.", why: "Fuel costs more.", markets: [{ symbol: "CL=F", direction: "up", changePct: 3.9, text: "Less supply." }], world: "Prices rise.", past: null, watch: "The next meeting.", concepts: ["OPEC+"], memberIds: ["n39", "n38"] } as StoryCard;
const digest = { section: "world", generatedAt: "2026-12-21T09:00:00Z", language: "en", provider: "x", news, quotes: [], stories: [card], analysis: { headline: "H", summary: [], events: [], outlooks: [] } } as unknown as Digest;

assert.equal(storyFor([digest], { section: "world", id: "gone" }), undefined, "a story that left the briefing: answered without it");
assert.equal(storyFor([digest], { section: "us", id: "oil" }), undefined, "only in its own section");
assert.equal(storyFor([digest]), undefined);
const story = storyFor([digest], { section: "world", id: "oil" })!;
const withStory = buildAskContext([digest], [], "", undefined, "", story);
const without = buildAskContext([digest], [], "", undefined, "");
assert.ok(withStory.text.startsWith("## The story the user is asking about"), "the story comes first");
for (const s of ["OPEC cut output.", "Fuel costs more.", "3.9", "The next meeting."]) assert.ok(withStory.text.includes(s), s);
assert.ok(withStory.text.includes("Headline 39"), "its own headlines are among the ones an answer can cite");
assert.ok(!without.text.includes("The story the user is asking about"));
assert.equal(askSystemPrompt("en"), askSystemPrompt("en", false), "a question about nothing in particular keeps its prompt");
assert.ok(askSystemPrompt("en", true).length > askSystemPrompt("en").length);

(async () => {
  const { POST } = await import("../../src/app/api/ask/route");
  const post = (body: unknown) => POST(new Request("http://localhost/api/ask", { method: "POST", headers: { "x-app-password": "pw" }, body: JSON.stringify(body) }));
  for (const bad of [{ section: "world", id: "../x" }, { section: "nope", id: "oil" }, { section: "world" }, "oil", { section: "world", id: "x".repeat(65) }])
    assert.equal((await post({ question: "why?", story: bad })).status, 400, JSON.stringify(bad));
  console.log("ASK STORY OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
