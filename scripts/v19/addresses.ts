/**
 * V_55: the addresses that only the browser walks opened: "Explain it to..." (/api/tell), the next 24 hours (/api/today) and the
 * calendar (/api/calendar), with cards, with headlines only, for a story that is gone, and for a bad request. And a list, so
 * that a new address without a test fails here.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fakeFetch, installClock, simEnv } from "../redis-sim";

/** Pictures and the sign-in library: opened by scripts/stress/crawl.cjs and the walks, which need a server. */
const BY_BROWSER = ["api/auth/[...nextauth]", "api/safe/image", "day/[section]/image", "long/image", "s/[section]/[id]/image", "tell/[section]/[id]/image", "week/[date]/image"];
const root = path.join(__dirname, "../..");
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const tests = walk(path.join(root, "scripts")).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(f, "utf8")).join("\n");
const app = path.join(root, "src/app");
const untested = walk(app).filter((f) => /[\\/]route\.tsx?$/.test(f)).map((f) => path.dirname(path.relative(app, f)).split(path.sep).join("/")).filter((r) => !tests.includes(`src/app/${r}/route`) && !BY_BROWSER.includes(r));
assert.deepEqual(untested, [], "every address has a test that calls it");

installClock("2026-12-18T15:00:00Z");
simEnv();
process.env.APP_PASSWORD = "pw";
let ai = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  if (/api\.groq\.com|generativelanguage/.test(String(input instanceof Request ? input.url : input))) ai++;
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const { refreshShared } = await import("../../src/lib/pipeline");
  const { loadDigest } = await import("../../src/lib/briefings");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const tell = await import("../../src/app/api/tell/route");
  const today = await import("../../src/app/api/today/route");
  const calendar = await import("../../src/app/api/calendar/route");
  const req = (p: string, pw = "pw") => new Request(`http://localhost/api/${p}`, { headers: pw ? { "x-app-password": pw } : {} });

  for (const [r, p] of [[tell, "tell?section=world&id=today"], [today, "today"], [calendar, "calendar?section=us"]] as const) assert.equal((await r.GET(req(p, ""))).status, 401, `${p}: closed without the password`);
  for (const p of ["tell", "tell?section=nope&id=today", "tell?section=interests&id=today", "tell?section=world&id=a%2Fb", "tell?section=world&id="]) assert.equal((await tell.GET(req(p))).status, 400, p);

  /* no briefing yet: the headlines, whose links lead to the day's page */
  const plain = await tell.GET(req("tell?section=world&id=today&lang=vi"));
  assert.equal(plain.status, 200);
  const p = (await plain.json()) as { title: string; written: boolean; text: Record<string, string>; send: Record<string, string>; open: Record<string, string> };
  assert.ok(p.title && p.text.friend.includes(p.title) && p.text.parents && p.text.class);
  assert.deepEqual(p.send, { friend: "/day/world", parents: "/day/world", class: "/day/world" });
  assert.equal(ai, 0, "never a model call");

  /* with a briefing: its first card, in every language, with a page of its own */
  await refreshShared("world", "en");
  const d = (await loadDigest("world"))!;
  assert.ok(d.stories?.length, "the test has cards");
  ai = 0;
  for (const { code } of LANGUAGES) {
    const r = await tell.GET(req(`tell?section=world&id=${d.stories![0].id}&lang=${code}`));
    assert.equal(r.status, 200, code);
    const j = (await r.json()) as typeof p;
    assert.equal(j.send.friend, `/s/world/${encodeURIComponent(d.stories![0].id)}`, code);
    assert.ok(Object.values(j.text).every((x) => x.trim() && !/undefined|NaN|\{\w+\}/.test(x)), code);
  }
  const gone = await tell.GET(req("tell?section=world&id=not-a-story"));
  assert.deepEqual([gone.status, gone.headers.get("cache-control"), (await gone.json()).error], [404, "no-store", "gone"]);
  assert.equal(ai, 0, "never a model call");

  /* the next 24 hours: says what it could not read, and then stands for a minute only */
  const t = await today.GET(req("today"));
  assert.equal(t.status, 200);
  const day = (await t.json()) as { missing: string[] };
  assert.ok(Array.isArray(day.missing));
  assert.match(t.headers.get("cache-control")!, /private/, "behind a password nothing is shared");

  /* the calendar: a shared tab never has somebody's own earnings dates */
  const c = await calendar.GET(req("calendar?section=us"));
  assert.equal(c.status, 200);
  const cal = (await c.json()) as { events: { kind: string }[]; generatedAt: string };
  assert.ok(cal.events.length && cal.events.every((e) => e.kind !== "earnings"), JSON.stringify(cal.events.slice(0, 3)));
  console.log("ADDRESSES OK");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
