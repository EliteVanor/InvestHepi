/**
 * V_33 follow-up: old news must not pass for today's, and one refused write must not hide stored values.
 * On Dec 21 2026 production answered some reads again while the tick had not run since Dec 17: the World tab
 * flipped between a briefing from Dec 17 and the live headlines, and its headline list was 4 days old.
 */
import assert from "node:assert/strict";
import { clock, fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

installClock("2026-12-21T15:00:00Z");
simEnv();
process.env.APP_PASSWORD = "pw";

let refuseWrites = false;
let reads = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) {
    const read = /^\[*"m?get"/i.test(String(init?.body ?? "").trim());
    if (read) reads++;
    else if (refuseWrites) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded." }), { status: 400 });
  }
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const store = await import("../../src/lib/store");
  const digestRoute = await import("../../src/app/api/digest/route");
  const newsRoute = await import("../../src/app/api/news/route");
  const { readStory } = await import("../../src/lib/stories/page");
  const { default: sitemap } = await import("../../src/app/sitemap");
  const get = async (route: { GET: (r: Request) => Promise<Response> }, p: string) => (await route.GET(new Request(`http://localhost/api/${p}`, { headers: { "x-app-password": "pw" } }))).json();
  const HOUR = 3600_000;
  const iso = (ago: number) => new Date(Date.now() - ago).toISOString();
  const card = (id: string) => ({ id, scope: "world", lang: "en", explainedAt: iso(0), title: `Story ${id}`, what: "w", why: "y", world: "", markets: [], past: null, concepts: [], memberIds: [], outlets: ["A"] });
  const brief = (ago: number) => ({ section: "world", generatedAt: iso(ago), language: "en", provider: "gemini:x", news: [], quotes: [], analysis: { headline: "", summary: [], events: [], outlooks: [] }, stories: [card("a"), card("b")] });

  /* a refused write leaves reads alone */
  await store.setJSON("k", 1);
  refuseWrites = true;
  await store.setJSON("mine", { n: 2 });
  assert.ok(store.storeDown(), "a refused write pauses AI spending");
  const r0 = reads;
  assert.equal(await store.getJSON("k"), 1);
  assert.equal(reads, r0 + 1, "a stored value is still read from Redis");
  assert.deepEqual(await store.getJSON("mine"), { n: 2 }, "a value Redis refused is read from this instance");
  assert.deepEqual(await store.getMany(["k", "mine"]), [1, { n: 2 }], "the same in a group read");
  assert.equal(await store.incrWindow("c", 60), 1);
  assert.equal(await store.incrWindow("c", 60), 2, "counters go on");
  refuseWrites = false;
  clock.ms += 61_000;
  await store.setJSON("k", 3);
  assert.equal(store.storeDown(), null, "a write that gets through ends it");
  assert.equal(await store.getJSON("mine"), null, "and Redis holds the truth again");

  /* a briefing over a day old is replaced by the day's headlines */
  await store.setJSON("digest:world:en", brief(23 * HOUR));
  let d = await get(digestRoute, "digest?section=world&lang=en");
  assert.equal(d.digest.provider, "gemini:x", "under a day old: the briefing");
  assert.equal(d.paused, undefined);
  await store.setJSON("digest:world:en", brief(25 * HOUR));
  d = await get(digestRoute, "digest?section=world&lang=en");
  assert.equal(d.digest.provider, "rules", "over a day old: today's headlines");
  assert.ok(d.digest.plainStories.length > 0);
  assert.equal(d.paused, true, "and the page says AI is paused");
  assert.equal(d.storeDown, undefined, "the store itself is fine");

  /* its stories still open, but not as today's list, and search engines aren't sent there */
  const s = await readStory("world", "a", "en");
  assert.ok(s.kind === "ok" && !s.view.current && !s.view.next && !s.view.prev, "an old story opens on its own");
  assert.ok(!(await sitemap()).some((u) => u.url.includes("/s/world/")), "an old briefing's stories leave the sitemap");

  /* a headline list nobody refreshed for hours is fetched live, once; a normal one is left alone */
  const item = { id: "old", title: "Old headline", link: "https://e.com/1", source: "A", publishedAt: iso(90 * HOUR) };
  await store.setJSON("news:world", { at: iso(90 * HOUR), items: [item], errors: [] });
  const n = await get(newsRoute, "news?section=world");
  assert.ok(Date.parse(n.at) > Date.now() - HOUR, "refreshed");
  assert.ok(!n.items.some((i: { id: string }) => i.id === "old"));
  assert.equal((await get(newsRoute, "news?section=world")).at, n.at, "then kept");
  const recent = iso(HOUR);
  await store.setJSON("news:us", { at: recent, items: [item], errors: [] });
  assert.equal((await get(newsRoute, "news?section=us")).at, recent, "an hour old: the tick's job, not the reader's");

  console.log("OLD NEWS OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
