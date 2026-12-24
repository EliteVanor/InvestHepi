/** V_33: a story's own page. What it reads and what that costs, its links, its words, and the files made from the same cards. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LANGUAGES } from "../../src/lib/languages";
import { pageLang } from "../../src/lib/page-lang";
import { appStoryPath, readStoryLink, storyPath, storyUrl } from "../../src/lib/stories/link";
import { storyQuestions } from "../../src/lib/stories/questions";
import { storyText } from "../../src/lib/stories/text";
import type { StoryCard } from "../../src/lib/stories/types";
import { rssFeed, xml } from "../../src/lib/rss";
import { clock, counts, fakeFetch, FAKE_URL, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-21T12:00:00Z");
simEnv();
let refusing = false;
let outside = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (!url.startsWith(FAKE_URL)) outside++;
  else if (refusing) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded." }), { status: 400 });
  return fakeFetch(input, init);
}) as typeof fetch;

const card = (id: string, o: Partial<StoryCard> = {}): StoryCard => ({
  id, scope: "world", kind: "important", lang: "en", explainedAt: "2026-12-21T09:00:00.000Z", outletsAtExplain: 2, title: `Title ${id}`, outlets: ["Reuters", "AP"],
  what: `What ${id}.`, why: "Why.", markets: [{ symbol: "CL=F", direction: "up", changePct: 3.9, text: "Less supply." }], world: "World.", past: null, concepts: ["OPEC+"], memberIds: [], ...o,
});

/* ---- links */
assert.equal(storyUrl("https://x.test", "us", "a~2", { pages: true, lang: "vi" }), "https://x.test/s/us/a~2?hl=vi", "a sent link never sets the reader's language (V_45)");
assert.deepEqual(readStoryLink(appStoryPath("us", "a", 1).slice(1)), { section: "us", id: "a", ask: 1 });
for (const ask of ["3", "-1", "x", "1e0", "How do I"]) assert.deepEqual(readStoryLink(`?s=us&story=a&ask=${encodeURIComponent(ask)}`), { section: "us", id: "a" }, "only a question's number, never its words");

(async () => {
  const { makeT } = await import("../../src/lib/i18n");
  const P = await import("../../src/lib/stories/page");
  const store = await import("../../src/lib/store");
  const { cardSlots } = await import("../../src/lib/translate");
  const en = makeT("en");

  /* ---- questions and text, in every language */
  for (const { code } of LANGUAGES) {
    const t = makeT(code);
    for (const c of [card("a"), card("b", { markets: [] }), card("c", { past: { id: "x", different: "y" } }), card("d", { markets: [], past: { id: "x", different: "y" } })]) {
      const q = storyQuestions(c, t);
      assert.ok(q.length >= 2 && q.length <= 3 && new Set(q).size === q.length, `${code}: ${q}`);
      assert.ok(q.every((x) => x.length <= 200 && !/[{}]|ask\./.test(x)), q.join("|"));
    }
  }
  const text = storyText(card("a", { watch: "" }), en);
  assert.match(text, /^Title a\n\nWhat a\.\n\nWhy it matters: Why\./);
  assert.ok(text.includes("+3.90%") && text.includes("Reuters, AP") && text.endsWith(en("story.trust")), text);
  assert.ok(!text.includes(en("story.watch")), "an empty part is left out");

  /* ---- reads */
  const digest = { section: "world", generatedAt: "2026-12-21T09:00:00.000Z", language: "en", provider: "gemini:x", news: [], quotes: [], analysis: { headline: "", summary: [], events: [], outlooks: [] }, stories: [card("a"), card("b"), card("c")] };
  await store.setJSON("digest:world:en", digest);
  await store.setJSON("story:world:old", card("old"));
  await store.setJSON("story:world:alt", card("alt"));
  await store.setJSON(`tr:card:world:alt:${card("alt").explainedAt}:vi`, cardSlots(card("alt")).map((s) => (s.text === "What alt." ? "Bản dịch." : s.text)));
  const used = async <T>(fn: () => Promise<T>) => {
    const s = snap();
    const v = await fn();
    return { v, n: since(s).total };
  };
  let r = await used(() => P.readStory("world", "b", "en"));
  assert.ok(r.v.kind === "ok" && r.v.view.current && r.v.view.prev?.id === "a" && r.v.view.next?.id === "c");
  assert.ok(r.n <= 1, `a story in the briefing is one read, was ${r.n}`);
  r = await used(async () => (await Promise.all(Array.from({ length: 50 }, (_, i) => P.readStory("world", "abc"[i % 3], "en"))))[0]);
  assert.equal(r.n, 0, "the next readers cost nothing for 5 minutes");
  r = await used(() => P.readStory("world", "old", "en"));
  assert.ok(r.v.kind === "ok" && !r.v.view.current && r.v.view.next?.id === "a", "a story that left the briefing still opens");
  assert.equal(r.n, 1);
  r = await used(() => P.readStory("world", "nope", "en"));
  assert.deepEqual([r.v.kind, r.n], ["gone", 1]);
  assert.equal((await used(() => P.readStory("world", "nope", "en"))).n, 0, "a miss is remembered too");
  r = await used(() => P.readStory("world", "../../x", "en"));
  assert.deepEqual([r.v.kind, r.n], ["gone", 0], "a malformed id never reaches the store");
  const vi = await P.readStory("world", "alt", "vi");
  assert.ok(vi.kind === "ok" && vi.view.card.what === "Bản dịch." && vi.view.card.lang === "vi", "a translation that exists is used");
  const de = await P.readStory("world", "alt", "de");
  assert.ok(de.kind === "ok" && de.view.card.lang === "en", "and none is made for a page view");
  clock.ms += 5 * 60_000 + 1;
  assert.ok((await used(() => P.readStory("world", "b", "en"))).n >= 1, "read again after 5 minutes");

  /* ---- the sitemap and the feed read the same kept briefing */
  process.env.APP_URL = "https://x.test";
  const { default: sitemap } = await import("../../src/app/sitemap");
  await sitemap();
  const sm = await used(() => sitemap());
  assert.equal(sm.n, 0);
  assert.ok(sm.v.some((u) => u.url === "https://x.test/s/world/a"), JSON.stringify(sm.v));
  assert.ok(!sm.v.some((u) => u.url.includes("interests")));
  const rss = await import("../../src/app/rss/[section]/route");
  const get = (section: string, q = "") => rss.GET(new Request(`https://x.test/rss/${section}${q}`), { params: Promise.resolve({ section }) });
  const feed = await get("world");
  assert.equal(feed.status, 200);
  const body = await feed.text();
  assert.equal(body.match(/<item>/g)?.length, 3);
  assert.equal((await get("interests")).status, 404, "a personal section has no feed");
  assert.equal((await get("us")).status, 503, "no cards yet: come back later, so a reader app keeps what it has");
  assert.equal(xml(`a<b>&"'\u0008]]>`), "a&lt;b&gt;&amp;&quot;&apos;]]&gt;");
  const f = rssFeed({ base: "https://x.test", section: "us", name: "US", lang: "en", t: en, at: "2026-12-21T09:00:00Z", cards: [card("a", { title: "<script>&", explainedAt: "2026-12-21T07:00:00Z" }), card("b")] });
  assert.ok(!f.includes("<script>") && f.indexOf("us:b:") < f.indexOf("us:a:"), "escaped, newest first");

  /* ---- a password-protected app publishes nothing */
  const { default: robots } = await import("../../src/app/robots");
  assert.deepEqual((robots().rules as { disallow: string }).disallow, "/api/");
  process.env.APP_PASSWORD = "pw";
  assert.equal(P.publicReading(), false);
  assert.equal((await get("world")).status, 404);
  assert.ok(!(await sitemap()).some((u) => u.url.includes("/s/")));
  delete process.env.APP_PASSWORD;

  /* ---- the store refuses: say so, don't call the story gone, and don't keep that answer */
  P.resetStoryPages();
  refusing = true;
  assert.equal((await P.readStory("us", "zzz", "en")).kind, "down");
  refusing = false;
  clock.ms += 61_000;
  assert.equal((await P.readStory("us", "zzz", "en")).kind, "gone", "asked again once the store answers");

  assert.equal(outside, 0, "no AI and no news fetch for any page view");

  /* ---- language */
  assert.equal(pageLang({ lang: "vi" }, "en-US"), "vi");
  assert.equal(pageLang({}, "vi-VN,vi;q=0.9,en;q=0.8"), "vi");
  assert.equal(pageLang({ lang: "xx" }, "nl,fr;q=0.5"), "fr");
  assert.equal(pageLang({}, null), "en");

  // Every "gone" answer is a real 404 (a page that says 200 stays in search results).
  assert.match(readFileSync("src/app/s/[section]/[id]/page.tsx", "utf8"), /notFound\(\)/);
  assert.ok(counts.size > 0);
  console.log("STORY PAGE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
