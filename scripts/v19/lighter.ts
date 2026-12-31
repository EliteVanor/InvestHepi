/**
 * V_46: what is no longer sent. A hidden tab gets ids, a visitor gets no My Interests (and costs nothing), an unchanged
 * answer is a 304, the CDN answers for what all readers get alike, and nothing is asked for again when no translation can come.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

installClock("2026-12-24T15:00:00Z");
simEnv();
let refusing = false;
let commands = 0;
let outside = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) {
    commands++;
    if (refusing) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500000." }), { status: 400 });
  } else outside++;
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const D = await import("../../src/components/shell/section-data");
  const MIN = 60_000;
  const none = () => ({ digest: {}, news: {}, predictions: {} });
  const names = (l: { kind: string; section: string }[]) => l.map((x) => `${x.kind}:${x.section}`).sort();

  /* ---- which loads are due */
  const first = D.dueLoads({ now: 0, last: none(), tab: "world", visible: true, hiddenSince: null, personal: false });
  assert.equal(first.length, 9);
  assert.ok(first.every((l) => l.section !== "interests"), "a visitor has no My Interests");
  assert.deepEqual(names(D.dueLoads({ now: 0, last: none(), tab: "us", visible: true, hiddenSince: null, saver: true })), ["digest:us", "news:us", "predictions:us"], "saving data: the open section only");
  const had = { digest: { us: 0 }, news: { us: 0 }, predictions: { us: 0 } };
  const due = (now: number, saver: boolean) => D.dueLoads({ now, last: had, tab: "us", visible: true, hiddenSince: null, saver, personal: false }).filter((l) => l.section === "us").length;
  assert.deepEqual([due(5 * MIN, false), due(14 * MIN, true), due(15 * MIN, true), due(30 * MIN, true)], [2, 0, 2, 3], "and three times less often");

  /* ---- the dot of a hidden tab: from ids until its list is here and newer */
  const n = (id: string) => ({ id, title: id }) as never;
  const digest = { generatedAt: "2026-12-24T08:00:00Z", news: [n("a")] } as never;
  assert.deepEqual(D.dotsFor(digest, undefined, { at: "2026-12-24T09:00:00Z", ids: ["a", "b"] }), { at: "2026-12-24T09:00:00Z", items: [{ id: "a" }, { id: "b" }] });
  assert.deepEqual(D.dotsFor(digest, { at: "2026-12-24T09:30:00Z", items: [n("c")] }, { at: "2026-12-24T09:00:00Z", ids: ["a"] })!.items.map((i) => i.id), ["c"], "the list is newer");
  assert.deepEqual(D.dotsFor(digest, { at: "2026-12-24T09:30:00Z", items: [n("c")] }, { at: "2026-12-24T10:00:00Z", ids: ["d"] })!.items.map((i) => i.id), ["d"], "the ids are newer");
  assert.deepEqual(D.dotsFor(digest, undefined, { at: "2026-12-24T09:00:00Z", ids: [] })!.items.map((i) => i.id), ["a"], "an empty answer hides nothing");
  assert.equal(D.dotsFor(null), null);

  /* ---- replies: accounts mode, a visitor */
  process.env.AUTH_SECRET = "s";
  process.env.AUTH_GOOGLE_ID = "i";
  process.env.AUTH_GOOGLE_SECRET = "g";
  const users = await import("../../src/lib/users");
  users.setSessionResolver(async () => null);
  const store = await import("../../src/lib/store");
  const routes = { digest: await import("../../src/app/api/digest/route"), news: await import("../../src/app/api/news/route"), predictions: await import("../../src/app/api/predictions/route") };
  const get = (p: string, headers: Record<string, string> = {}) => routes[p.split("?")[0] as keyof typeof routes].GET(new Request(`http://localhost/api/${p}`, { headers }));
  const cc = (r: Response) => r.headers.get("cache-control") ?? "";

  commands = outside = 0;
  for (const p of ["digest?section=interests&lang=vi", "news?section=interests&lang=vi", "news?section=interests&ids=1", "predictions?section=interests&lang=vi", "predictions?section=interests&inputs=1"]) {
    const r = await get(p);
    assert.equal(r.status, 200, p);
    assert.match(cc(r), /^private/, p);
  }
  assert.deepEqual([commands, outside], [0, 0], "a visitor's My Interests reads nothing and asks nobody");

  const items = Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, title: `Headline ${i} about the oil price`, link: `https://news.example/${"x".repeat(200)}${i}`, source: "Example", publishedAt: "2026-12-24T14:50:00Z" }));
  await store.setJSON("news:world", { at: "2026-12-24T14:55:00Z", items, errors: [] });
  const full = await get("news?section=world&lang=en");
  const tag = full.headers.get("etag")!;
  const body = await full.text();
  const ids = await (await get("news?section=world&ids=1")).text();
  assert.equal(JSON.parse(ids).ids.length, 60);
  assert.ok(ids.length * 20 < body.length, `ids weigh ${ids.length} bytes, the list ${body.length}`);
  assert.match(tag, /^W\/"/);
  assert.match(cc(full), /^public, max-age=0, s-maxage=60, stale-while-revalidate=300$/, "the same for every reader: the CDN answers");
  assert.match(cc(await get("news?section=world&lang=en&fresh=1")), /^private/, "after Refresh: past the CDN");
  assert.match(cc(await get("news?section=world")), /^private/, "without a language it follows the reader's own setting");
  assert.match(cc(await get("predictions?section=world&lang=de")), /^public/);
  assert.match(cc(await get("news?section=vn&lang=en")), /^private/, "an empty list is not kept");
  await store.setJSON("digest:us:en", { section: "us", generatedAt: "2026-12-24T14:00:00Z", language: "en", quotes: [], news: [], stories: [], analysis: { headline: "h", events: [] } });
  assert.match(cc(await get("digest?section=us&lang=en")), /^public/);
  assert.match(cc(await get("digest?section=us&lang=de")), /^private/, "it waits for its translation");
  assert.match(cc(await get("digest?section=us")), /^private/);
  assert.match(cc(await get("digest?section=us&lang=en&at=2026-12-23T14:00:00Z")), /^private/, "an old one");

  /* a signed-in reader's own answer: 304 while it is the same */
  users.setSessionResolver(async () => ({ user: { email: "a@example.com", name: "A" } }) as never);
  const mine = await get("news?section=interests&lang=en");
  const same = await get("news?section=interests&lang=en", { "if-none-match": mine.headers.get("etag")! });
  if ((await mine.clone().json()).refreshing) assert.ok([200, 304].includes(same.status));
  const { sameOrJson } = await import("../../src/lib/same-reply");
  const ask = (h: Record<string, string>, b: unknown = { a: 1 }) => sameOrJson(new Request("http://localhost/x", { headers: h }), b);
  const t = ask({}).headers.get("etag")!;
  for (const h of [t, t.replace("W/", ""), `"other", ${t}`]) assert.equal(ask({ "if-none-match": h }).status, 304, h);
  assert.equal(await ask({ "if-none-match": t }).text(), "");
  assert.equal(ask({ "if-none-match": t }, { a: 2 }).status, 200, "changed: sent");
  assert.equal(sameOrJson(new Request("http://localhost/x", { headers: { "if-none-match": t } }), { a: 1 }, { "Cache-Control": "public, s-maxage=60" }).status, 200, "what the CDN keeps is always whole");

  /* ---- the store refuses: no AI runs, so the page is not told to ask again */
  users.setSessionResolver(async () => null);
  refusing = true;
  await store.getJSON("something-new");
  assert.ok(store.storeDown());
  const down = await get("news?section=world&lang=vi");
  const j = (await down.json()) as { items: unknown[]; translating?: boolean };
  assert.ok(j.items.length > 0 && !j.translating, "no translation can come");
  assert.match(cc(down), /^public/);

  /* ---- the limits themselves */
  assert.ok(Number(/LIMIT_KB = (\d+)/.exec(readFileSync("scripts/first-load-size.mjs", "utf8"))![1]) <= 160, "first load");
  assert.doesNotMatch(readFileSync("src/lib/config.ts", "utf8"), /https?:\/\//, "config.ts is in the browser: addresses of feeds live in feeds.ts");
  const css = readFileSync("src/app/styles/1-core.css", "utf8");
  assert.match(css, /\[data-saver\] \.ambient \{ display: none; \}/);
  assert.match(css, /\[data-saver\] \*[^{]*\{[^}]*backdrop-filter: none !important/);
  assert.match(css, /\.hero-meta > span:first-child \{ flex: 0 0 100%; \}/, "the age of a briefing grows by itself and must not push other words to a new line");
  const panels = readFileSync("src/app/styles/4-panels-and-track.css", "utf8");
  for (const rule of [`[data-side="rail"] .shell-wait { --side: 64px; }`, `[data-dock="closed"] .shell-wait { --dock: 56px; }`, `[data-dock="none"] .shell-wait { --dock: 0px; }`]) assert.ok(panels.includes(rule), "a wide screen's columns stand before the app is here");
  assert.ok(panels.includes(".shell { grid-template-columns: 248px minmax(0, 1fr) 380px;") && panels.includes(".shell-wait { --side: 248px; --dock: 380px;"), "the same columns as the app's");
  assert.match(css, /\.below-wait \{ min-height/, "the footer does not jump when the lower half arrives");
  // Whatever asks again and again asks less often while data is saved.
  for (const f of ["day-card", "home-block", "today-view", "stock-page"]) assert.match(readFileSync(`src/components/${f}.tsx`, "utf8"), /useAsk<[^;]*AGAIN_MS\)/, f);
  assert.match(readFileSync("src/lib/ask-again.ts", "utf8"), /slower\(everyMs\)/); // the one place since V_55
  assert.match(readFileSync("src/components/live.tsx", "utf8"), /saving\(\) \?/);
  console.log("LIGHTER OK");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
