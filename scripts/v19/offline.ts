/** V_33: opening the app without a network. The worker keeps the page and its files only; the page keeps shared briefings only. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import type { Digest } from "../../src/lib/types";

/** A small Cache API: enough for sw.js and offline.ts. */
class FakeCache {
  m = new Map<string, Response>();
  k = (r: unknown) => new URL(typeof r === "string" ? r : (r as Request).url, "https://x.test").href;
  async match(r: unknown) { return this.m.get(this.k(r))?.clone(); }
  async put(r: unknown, res: Response) { this.m.set(this.k(r), res); }
  async keys() { return [...this.m.keys()].map((url) => ({ url })); }
  async delete(r: unknown) { return this.m.delete(this.k(r)); }
}
const all = new Map<string, FakeCache>();
const caches = { open: async (n: string) => all.get(n) ?? (all.set(n, new FakeCache()), all.get(n)!), keys: async () => [...all.keys()], delete: async (n: string) => all.delete(n) };

let online = true;
let hits = 0;
/** The network stops in the middle of an answer. */
let cut = false;
const fetchIt = async (r: unknown) => {
  hits++;
  if (!online) throw new TypeError("Failed to fetch");
  if (cut) return new Response(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode("half")), c.error(new TypeError("network"))) }));
  return new Response(`body of ${typeof r === "string" ? r : (r as { url: string }).url}`);
};
const on: Record<string, (e: unknown) => void> = {};
const scope = { location: { origin: "https://x.test" }, addEventListener: (k: string, f: (e: unknown) => void) => (on[k] = f), skipWaiting() {}, clients: { claim: async () => {} } };
vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self: scope, caches, fetch: fetchIt, URL, Response, Promise, Array, Math });

/** What the worker answers, or null when it leaves the request alone. */
const ask = async (url: string, o: { mode?: string; method?: string } = {}): Promise<Response | null> => {
  let got: Promise<Response> | null = null;
  on.fetch({ request: { url, mode: o.mode ?? "cors", method: o.method ?? "GET" }, respondWith: (p: Promise<Response>) => (got = p) });
  return got;
};
const X = "https://x.test";

(async () => {
  /* never touched: the API, story pages, sign-in, other sites, writes */
  for (const [u, o] of [["/api/digest?section=world", {}], ["/api/me", {}], ["/s/world/a", { mode: "navigate" }], ["/api/auth/signin", { mode: "navigate" }], ["/admin", { mode: "navigate" }], ["/", { mode: "navigate", method: "POST" }]] as const)
    assert.equal(await ask(X + u, o), null, u);
  assert.equal(await ask("https://other.test/_next/static/a.js"), null);

  /* the page: from the network while there is one, else the last copy */
  assert.match(await (await ask(`${X}/`, { mode: "navigate" }))!.text(), /body of/);
  await new Promise((r) => setTimeout(r, 5));
  online = false;
  assert.equal((await ask(`${X}/?s=us&story=a`, { mode: "navigate" }))!.status, 200, "a link into the app opens the saved page");
  all.get("ih-page-1")!.m.clear();
  await assert.rejects(ask(`${X}/`, { mode: "navigate" }), /Failed to fetch/, "nothing saved: the browser's own offline page");
  online = true;

  /* glossary pages (V_34): from the network, and again without one once read; at most 40 */
  const learn = (u: string) => ask(`${X}/learn${u}`, { mode: "navigate" });
  assert.match(await (await learn("/dividend?lang=vi"))!.text(), /dividend/);
  await new Promise((r) => setTimeout(r, 5));
  online = false;
  assert.match(await (await learn("/dividend?lang=vi"))!.text(), /dividend/);
  await assert.rejects(learn("/dividend?lang=fr"), /Failed to fetch/, "another language was never read");
  online = true;
  for (let i = 0; i < 60; i++) await learn(`/w${i}`);
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(all.get("ih-read-1")!.m.size <= 40, `${all.get("ih-read-1")!.m.size} pages kept`);
  assert.equal(await ask(`${X}/learn/a/b`, { mode: "navigate" }), null);

  /* the pages for beginners (V_36): kept when opened, and on the very first visit too, before this worker ran */
  const open = (u: string) => ask(`${X}${u}`, { mode: "navigate" });
  let kept: Promise<unknown> = Promise.resolve();
  const keep = async (page: unknown) => (on.message({ data: { type: "keep", urls: [], page }, waitUntil: (p: Promise<unknown>) => (kept = p) }), await kept);
  await keep("/safe?lang=vi");
  await open("/start?lang=fr");
  await new Promise((r) => setTimeout(r, 5));
  online = false;
  assert.match(await (await open("/safe?lang=vi"))!.text(), /safe/);
  assert.match(await (await open("/start?lang=fr"))!.text(), /start/);
  online = true;
  const before = all.get("ih-read-1")!.m.size;
  for (const bad of ["/api/me", "/s/world/a", "/admin", "https://evil.test/safe", 7, undefined]) await keep(bad);
  assert.equal(all.get("ih-read-1")!.m.size, before, "a page that is not on the list is never kept");

  /* the long view (V_40) writes each choice into its address: one copy a language serves them all */
  await keep("/long?i=sp500&y=10&lang=de");
  await open("/long?i=dax&y=5&lang=de");
  await open("/long");
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await all.get("ih-read-1")!.keys()).filter((k) => k.url.includes("/long")).length, 2, "German, and the one without a language");
  online = false;
  assert.ok(await open("/long?i=gold&y=all&in=EUR&lang=de"), "a choice never opened with a network");
  assert.ok(await open("/long?i=gold&y=1&lang=ja"), "opened without a language, then a choice made");
  await assert.rejects(async () => open("/learn/never?lang=de"));
  online = true;

  /* the next 24 hours (V_42) keep the market in the address: one copy a language as well */
  await keep("/today?market=vn&lang=de");
  await open("/today?market=jp&lang=de");
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await all.get("ih-read-1")!.keys()).filter((k) => k.url.includes("/today")).length, 1);
  online = false;
  assert.ok(await open("/today?market=kr&lang=de"), "a market never opened with a network");
  online = true;

  /* V_41: the network stops halfway through a page the reader already had: the old copy stays */
  await open("/start?lang=fr");
  await open("/learn/etf");
  await new Promise((r) => setTimeout(r, 5));
  cut = true;
  await open("/start?lang=fr");
  await new Promise((r) => setTimeout(r, 5));
  cut = online = false;
  assert.match(await (await open("/start?lang=fr"))!.text(), /body of .*start/);
  online = true;
  const asked = hits;
  await keep("/start?lang=fr");
  assert.equal(hits, asked, "a page already kept is not downloaded a second time");

  /* files: asked for once, and old releases don't pile up */
  await ask(`${X}/_next/static/a.js`);
  const h = hits;
  await ask(`${X}/_next/static/a.js`);
  assert.equal(hits, h, "a kept file is not downloaded again");
  let done: Promise<unknown> = Promise.resolve();
  on.message({ data: { type: "keep", urls: Array.from({ length: 200 }, (_, i) => `${X}/_next/static/f${i}.js`).concat("https://evil.test/_next/static/x.js", `${X}/api/me`) }, waitUntil: (p: Promise<unknown>) => (done = p) });
  await done;
  const files = (await all.get("ih-files-1")!.keys()).map((k) => k.url);
  assert.ok(files.length <= 120, `${files.length} files kept`);
  assert.ok(files.every((f) => f.startsWith(`${X}/_next/static/`)));

  /* the page's own part */
  (globalThis as unknown as { caches: unknown }).caches = caches;
  const O = await import("../../src/lib/offline");
  const d = (section: string) => ({ section, generatedAt: "2026-12-21T09:00:00Z", news: [], quotes: [], analysis: {} }) as unknown as Digest;
  await O.saveBriefing("world", "en", d("world"));
  await O.saveBriefing("interests", "en", d("interests"));
  assert.equal((await O.savedBriefing("world", "en"))?.section, "world");
  assert.equal(await O.savedBriefing("world", "vi"), null, "per language");
  assert.equal(await O.savedBriefing("interests", "en"), null, "My Interests is personal: never kept");
  assert.ok(![...all.get("ih-briefings-1")!.m.keys()].some((k) => k.includes("interests")));
  for (const bad of ["{", "null", '{"section":"us"}', '{"section":"world","generatedAt":1}']) {
    await all.get("ih-briefings-1")!.put("/offline/us/en", new Response(bad));
    assert.equal(await O.savedBriefing("us", "en"), null, `damaged: ${bad}`);
  }
  // V_35: the numbers of the day, per market; a broken copy counts as none.
  await O.saveDay("vn", { at: "2026-12-22T09:00:00Z", missing: ["gold"] });
  assert.deepEqual(await O.savedDay("vn"), { at: "2026-12-22T09:00:00Z", missing: ["gold"] });
  assert.equal(await O.savedDay("us"), null);
  for (const bad of ["{}", "null", "x"]) {
    await all.get("ih-briefings-1")!.put("/offline/day1/us", new Response(bad));
    assert.equal(await O.savedDay("us"), null, bad);
  }
  assert.ok(O.noAnswer(new TypeError("Failed to fetch")) && !O.noAnswer(new Error("500")), "an error answer is not 'offline'");

  /* an update of the worker keeps the briefings */
  await caches.open("ih-files-0");
  on.activate({ waitUntil: (p: Promise<unknown>) => (done = p) });
  await done;
  assert.deepEqual([...all.keys()].sort(), ["ih-briefings-1", "ih-files-1", "ih-page-1", "ih-read-1"]);
  delete (globalThis as unknown as { caches?: unknown }).caches;
  assert.equal(await O.savedBriefing("world", "en"), null, "a browser without the Cache API");
  console.log("OFFLINE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
