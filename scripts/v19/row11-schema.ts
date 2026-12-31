/** v19 row 11 (NEWS-5): an empty or placeholder model reply is a failure, never a briefing and never a set of calls: the next model is asked, and the stored AI briefing stays. */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-11-19T14:00:00Z");
process.env.VERCEL = "1";
process.env.GROQ_API_KEY = "x";
process.env.GEMINI_API_KEY = "y";
delete process.env.ANTHROPIC_API_KEY;
delete process.env.LLM_PROVIDER;

let reply = "{}";
const asked: string[] = [];
globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input);
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) {
    asked.push(new URL(url).host);
    return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { status: 200 });
  }
  return new Response("{}", { status: 404 });
}) as typeof fetch;

(async () => {
  const { extractJSON, saidText, directionOf } = await import("../../src/lib/llm/reply");
  const { explainStories, parseExplain } = await import("../../src/lib/stories/explain");
  const { parsePrediction } = await import("../../src/lib/llm/predict");
  const { storeBriefing } = await import("../../src/lib/briefings");
  const { getJSON } = await import("../../src/lib/store");

  // What a reply is read as.
  assert.deepEqual(extractJSON('Here:\n```json\n{"a":1}\n```\nDone {x}'), { a: 1 });
  assert.deepEqual(extractJSON('Sure! {"a":{"b":2}} Hope this helps'), { a: { b: 2 } });
  assert.throws(() => extractJSON("I cannot help with that"), /no JSON object/);
  for (const nothing of [null, undefined, "", "  ", "N/A", "n/a", "None", "null", "TBD", "-", "—", "...", " Unknown "]) assert.equal(saidText(nothing), "", JSON.stringify(nothing));
  for (const text of ["No change", "None of the banks fell", "0", "Nasdaq"]) assert.equal(saidText(text), text);
  assert.equal(saidText(5), "5");
  assert.deepEqual(["Up", " upward", "Bullish", "DOWN", "bearish", "sideways", null].map(directionOf), ["up", "up", "up", "down", "down", "flat", "flat"]);

  // Story cards made of placeholders are no cards.
  const empties = [{}, { big_picture: "" }, { big_picture: ["N/A", " "], stories: [] }, { big_picture: ["-"], stories: [{ story: "S1", title: "None", what: "TBD", why: "n/a" }] }];
  for (const bad of empties) assert.throws(() => parseExplain(bad), /no usable content/, JSON.stringify(bad));
  const mixed = parseExplain({ big_picture: ["N/A", "Stocks rose."], stories: [{ story: "S1", title: "T", what: "It rose.", why: "N/A", world: "none", watch: "TBD", correction: "None", markets: [{ ticker: "SPY", direction: "Bullish", text: "n/a" }] }], watch: ["Unknown"], movers: [{ ticker: "SPY", why: "N/A" }] });
  assert.deepEqual(mixed.big_picture, ["Stocks rose."]);
  assert.deepEqual([mixed.stories[0].why, mixed.stories[0].world, mixed.stories[0].watch, mixed.stories[0].correction], ["", "", undefined, undefined]);
  assert.deepEqual([mixed.stories[0].markets[0], mixed.watch, mixed.movers[0].why], [{ ticker: "SPY", direction: "up", text: "" }, [], ""]);

  // End to end: every model answers with nothing. The run fails after asking each, and the rule-based copy does not replace the stored AI briefing.
  const news = Array.from({ length: 3 }, (_, i) => ({ id: `n${i}`, title: `Headline ${i}`, link: `https://n/${i}`, source: "S", publishedAt: "2026-11-19T12:00:00.000Z" }));
  const stories = news.map((n) => ({ id: `s-${n.id}`, members: [n], outlets: ["S"], firstSeen: n.publishedAt, lastSeen: n.publishedAt, lang: "en", kind: "important" }));
  const input = { scope: "world", section: "world", stories, covered: [], market: { quotes: [], macro: [] }, calendar: [], lang: "en", now: new Date() } as never;
  const digest = (provider: string, generatedAt: string, summary: string[]) => ({ section: "world", generatedAt, provider, analysis: { headline: "h", mood: "mixed", summary, events: [], watchNext: [], movers: [] }, news, quotes: [], feedErrors: [] }) as never;
  await storeBriefing("digest:row11", digest("gemini:test", "2026-11-19T10:00:00.000Z", ["kept"]));
  for (const empty of empties.map((e) => JSON.stringify(e))) {
    reply = empty;
    asked.length = 0;
    await assert.rejects(explainStories(input, "shared"), /All AI providers failed/, empty);
    assert.ok(asked.length >= 2, `the next model was tried (${asked})`);
    const { shown, keptAi } = await storeBriefing("digest:row11", digest("rules", "2026-11-19T14:00:00.000Z", ["rules"]));
    assert.equal(keptAi, true);
    assert.equal((shown as { provider: string }).provider, "gemini:test");
  }
  const stored = await getJSON<{ provider: string; analysis: { summary: string[] } }>("digest:row11");
  assert.deepEqual([stored!.provider, stored!.analysis.summary], ["gemini:test", ["kept"]], "the previous AI briefing is still in place");

  // A real reply is used.
  reply = JSON.stringify({ big_picture: ["Real."], stories: [{ story: "S1", title: "T", what: "It happened.", why: "It matters.", source_ids: ["n0", "n0", "n9", "n1"] }] });
  const real = await explainStories(input, "shared");
  assert.deepEqual([real.bigPicture, real.cards.map((c) => c.id)], [["Real."], ["s-n0"]]);

  // Calls: a reply without one is a failure, so the next model is asked (V_63).
  for (const none of [{}, { calls: [] }, { calls: "none" }]) assert.throws(() => parsePrediction(none), /no calls/, JSON.stringify(none));
  assert.equal(parsePrediction({ calls: [{ ticker: "SPY" }] }).calls.length, 1);
  console.log("ROW11 OK");
})();
