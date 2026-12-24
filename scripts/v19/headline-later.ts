/**
 * V_25: a reader never waits on the AI for headlines. The UX pass found the Vietnam list took 27-38 s
 * for English readers on first load (the route translated 40 titles before answering). Now the list
 * comes back at once with `translating: true`, the titles are translated after the reply, and the next
 * ask has them. Kept translations are read in one MGET (it was one GET per headline, ~60 a request).
 */
import assert from "node:assert/strict";
import { counts, fakeFetch, FAKE_URL, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-18T03:00:00Z");
simEnv();
let aiCalls = 0;
let refuses = false;
let release: () => void = () => {};
let gate = new Promise<void>((r) => (release = r));
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) {
    aiCalls++;
    if (refuses) return new Response("{}", { status: 500 });
    await gate; // the AI is slow: the reply must not wait for it
  }
  return fakeFetch(input, init);
}) as typeof fetch;
void FAKE_URL;

(async () => {
  const store = await import("../../src/lib/store");
  const { newsKey } = await import("../../src/lib/headlines");
  const route = await import("../../src/app/api/news/route");
  const items = Array.from({ length: 60 }, (_, i) => ({
    id: `h${i}`,
    title: `Giá vàng hôm nay tăng mạnh phiên ${i} theo thị trường thế giới`,
    link: `https://vnexpress.net/${i}`,
    source: "VnExpress",
    publishedAt: "2026-12-18T02:00:00Z",
  }));
  await store.setJSON(newsKey("vn"), { at: "2026-12-18T02:55:00Z", items, errors: [] });

  const t0 = Date.now();
  const s0 = snap();
  const r1 = (await (await route.GET(new Request("http://localhost/api/news?section=vn&lang=en"))).json()) as { items: { title: string; titleOrig?: string }[]; translating?: boolean };
  assert.equal(r1.translating, true, "the reply says titles are on their way");
  assert.equal(r1.items.length, 60);
  assert.ok(r1.items.every((i) => !i.titleOrig), "titles as published for now");
  assert.ok(Date.now() - t0 < 2000, "answered without waiting for the AI");
  const reads = [...since(s0).counts];
  const of = (cmd: string) => reads.filter(([k]) => k.startsWith(cmd + " ")).reduce((a, [, n]) => a + n, 0);
  assert.ok(of("GET") <= 2, `kept translations are not read one GET per headline: ${JSON.stringify(reads)}`);
  assert.equal(of("MGET"), 1, "one MGET for every title");

  // The AI answers; the background job stores the translations.
  release();
  for (let i = 0; i < 50 && !(await store.getJSON(`tr:hl:h0:en`)); i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(aiCalls > 0, "the translation ran after the reply");
  gate = Promise.resolve();
  const r2 = (await (await route.GET(new Request("http://localhost/api/news?section=vn&lang=en"))).json()) as { items: { title: string; titleOrig?: string }[]; translating?: boolean };
  const done = r2.items.filter((i) => i.titleOrig).length;
  assert.equal(done, 40, "the first batch of 40 is translated on the next ask");
  assert.equal(r2.translating, true, "the other 20 follow");
  void counts;

  // V_46: the AI does not answer. Said once, then the page is not told to ask again (it did, every 12 s, and each time the AI was tried again).
  refuses = true;
  const ask = async () => ((await (await route.GET(new Request("http://localhost/api/news?section=vn&lang=de"))).json()) as { translating?: boolean }).translating;
  assert.equal(await ask(), true);
  for (let i = 0, was = -1; i < 40 && was !== aiCalls; i++) (was = aiCalls), await new Promise((r) => setTimeout(r, 100));
  const tried = aiCalls;
  assert.equal(await ask(), undefined, "no translation is on its way");
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(aiCalls, tried, "and none is tried");
  console.log("HEADLINE LATER OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
