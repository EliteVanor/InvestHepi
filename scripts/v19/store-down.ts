/**
 * V_25: when Redis refuses (Upstash's free monthly limit ran out on Dec 16 2026 and every route answered
 * 500 for days), the site keeps serving: reads fall back to this instance's memory, the World briefing
 * is the rule-based copy built from live headlines, the headline list is fetched live, status answers,
 * the tick spends nothing (no AI, no grading, no emails) and no model is called. When Redis answers
 * again, everything goes back to normal.
 * V_55: while it refuses, no slot is called late. Nothing can be recorded, so every slot looked late, and from Dec 21 to 29 2026 the
 * backup workflow failed after almost every slot with a reason that was not the real one.
 */
import assert from "node:assert/strict";
import { clock, fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

installClock("2026-12-18T15:00:00Z");
simEnv();
process.env.APP_PASSWORD = "pw"; // single-user owner writes need the password on a deployment

let refusing = false;
let wrongType = false;
let redisCalls = 0;
let aiCalls = 0;
let feedsDead = false;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) {
    redisCalls++;
    // What Upstash answers once the monthly allowance is used up.
    if (wrongType) return new Response(JSON.stringify({ error: "WRONGTYPE Operation against a key holding the wrong kind of value" }), { status: 400 });
    if (refusing) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500000." }), { status: 400 });
  }
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) aiCalls++;
  if (feedsDead && /rss|news\.google|feeds|\.xml|\/feed/.test(url)) return new Response("", { status: 500 });
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const store = await import("../../src/lib/store");
  const S = await import("../../src/lib/scheduler");
  const M = await import("../../src/lib/llm/models");
  const digestRoute = await import("../../src/app/api/digest/route");
  const newsRoute = await import("../../src/app/api/news/route");
  const statusRoute = await import("../../src/app/api/status/route");
  const settingsRoute = await import("../../src/app/api/settings/route");
  const users = await import("../../src/lib/users");
  const req = (p: string) => new Request(`http://localhost/api/${p}`, { headers: { "x-app-password": "pw" } });

  /* healthy: a stored value reads back, nothing is down */
  await store.setJSON("k", { n: 1 });
  assert.deepEqual(await store.getJSON("k"), { n: 1 });
  assert.equal(store.storeDown(), null);

  /* a command error that isn't about availability is a bug to see, not an outage */
  wrongType = true;
  await assert.rejects(store.getJSON("k"), /WRONGTYPE/, "a WRONGTYPE answer is thrown");
  assert.equal(store.storeDown(), null, "and does not mark the store down");
  wrongType = false;

  /* Redis starts refusing */
  refusing = true;
  assert.deepEqual(await store.getJSON("k"), { n: 1 }, "a value this instance read is served from memory");
  assert.ok(store.storeDown(), "the refusal is noticed");
  const before = redisCalls;
  await store.getJSON("k");
  await store.getMany(["k", "x"]);
  assert.equal(redisCalls, before, "while marked down, reads don't go to Redis");
  await store.setJSON("k2", 5);
  assert.equal(redisCalls, before, "a write right after a refusal doesn't wait on Redis again");
  clock.ms += 5_000;
  await store.setJSON("k2", 5);
  assert.equal(redisCalls, before + 1, "5 s later a write tries it (a blip must not drop a minute of saves)");
  assert.equal(await store.getJSON("k2"), 5, "a write while down is kept in memory");
  assert.equal(await store.getJSON("never"), null, "a key this instance never saw is null, not an error");
  assert.deepEqual(await store.getMany(["k", "never"]), [{ n: 1 }, null], "MGET falls back too");
  assert.equal(await store.incrWindow("c", 60), 1);
  assert.equal(await store.incrWindow("c", 60), 2, "counters count per instance while down");
  const lock = await store.takeLock("lk", 30);
  assert.ok(lock, "a lock is taken on this instance");
  assert.equal(await store.takeLock("lk", 30), null, "and held");
  await store.releaseLock("lk", lock!);
  assert.ok(await store.takeLock("lk", 30), "and released");

  /* the routes answer */
  const d = await digestRoute.GET(req("digest?section=world&lang=en"));
  assert.equal(d.status, 200, "the World briefing answers");
  const dj = (await d.json()) as { digest: { provider: string; news: unknown[] } | null; storeDown?: boolean };
  assert.equal(dj.storeDown, true);
  assert.equal(dj.digest?.provider, "rules", "readers get the rule-based copy");
  assert.ok((dj.digest?.news.length ?? 0) > 0, "built from live headlines");
  // V_35: the same for every reader, so the CDN may share it where reading is open; never behind a password, never My Interests.
  assert.equal(d.headers.get("cache-control"), "private, no-cache", "behind a password no shared cache keeps it");
  delete process.env.APP_PASSWORD;
  assert.match((await digestRoute.GET(new Request("http://localhost/api/digest?section=world&lang=en"))).headers.get("cache-control") ?? "", /^public, max-age=0, s-maxage=60/);
  assert.equal((await digestRoute.GET(new Request("http://localhost/api/digest?section=interests&lang=en"))).headers.get("cache-control"), "private, no-cache", "My Interests is one reader's own");
  process.env.APP_PASSWORD = "pw";

  const n = await newsRoute.GET(req("news?section=vn"));
  assert.equal(n.status, 200, "the headline list answers");
  const nj = (await n.json()) as { at: string | null; items: unknown[] };
  assert.ok(nj.items.length > 0 && nj.at, "fetched live");
  const firstAt = nj.at;
  clock.ms += 5 * 60_000;
  const n2 = (await (await newsRoute.GET(req("news?section=vn"))).json()) as { at: string };
  assert.equal(n2.at, firstAt, "kept 15 minutes, not fetched on every request");

  // V_47: a server that starts while no feed answers is not without news for a quarter of an hour.
  feedsDead = true;
  const size = async () => {
    const list = (await (await newsRoute.GET(req("news?section=us"))).json()) as { items: unknown[] };
    const page = (await (await digestRoute.GET(req("digest?section=us&lang=en"))).json()) as { digest: { news: unknown[] } };
    return [list.items.length, page.digest.news.length].map((x) => x > 0);
  };
  assert.deepEqual(await size(), [false, false]);
  feedsDead = false;
  clock.ms += 30_000;
  assert.deepEqual(await size(), [false, false], "not asked again at every request");
  clock.ms += 31_000;
  assert.deepEqual(await size(), [true, true], "asked again after a minute");

  const st = await statusRoute.GET(req("status?schedule=1"));
  assert.equal(st.status, 200, "status answers");
  const sj = (await st.json()) as { storeDown: string | null };
  assert.ok(sj.storeDown, "and says since when Redis refuses");
  assert.ok(!JSON.stringify(sj).includes("max requests"), "the cause stays in the server log");

  /* a change that can't be saved is reported, not acknowledged; writes still try Redis each time */
  clock.ms += 5_000; // the news route's own write just failed; a write retries 5 s after the last refusal
  const w0 = redisCalls;
  const put = await settingsRoute.PUT(new Request("http://localhost/api/settings", { method: "PUT", headers: { "x-app-password": "pw" }, body: JSON.stringify({ timeZone: "Asia/Ho_Chi_Minh" }) }));
  assert.equal(put.status, 503, "the reader is told the change didn't save");
  assert.equal(((await put.json()) as { error: string }).error, "store");
  assert.ok(redisCalls > w0, "the save asked Redis although it was marked down");

  /* a request that only reads (or spent AI on an answer) still gets its answer when a side write is lost */
  clock.ms += 5_000;
  const ask = await users.gate(new Request("http://localhost/api/ask", { method: "POST", headers: { "x-app-password": "pw" } }), {}, async () => {
    await store.setJSON("side", 1);
    return Response.json({ answer: "paid for" });
  });
  assert.equal(ask.status, 200, "an answer isn't thrown away for a lost cache write");

  /* nothing is spent while down */
  const ai0 = aiCalls;
  const tick = await S.runTick({ sleep: async () => {} });
  assert.ok(tick.storeDown, `the tick does nothing: ${JSON.stringify(tick)}`);
  assert.ok(!tick.unit && !tick.graded && !tick.headlines);
  const T = await import("../../src/app/api/cron/tick/route");
  process.env.CRON_SECRET = "cron";
  const poke = () => T.GET(new Request("http://localhost/api/cron/tick?src=github", { headers: { authorization: "Bearer cron" } }));
  clock.ms = Date.parse("2026-12-18T22:25:00Z"); // 65 minutes after the 21:20 briefing's time
  const told = await poke();
  const said = await told.json();
  assert.deepEqual([told.status, said.ok, said.late, typeof said.storeDown], [200, false, [], "string"], "the tick names the database, not the slots");
  assert.deepEqual((await S.scheduleReport(clock.ms)).late, [], "nor does the owner's panel");
  const def = M.modelDef("groq120")!;
  assert.equal((await M.available(def, "shared")).ok, false, "no model is offered");
  assert.equal(aiCalls, ai0, "no AI call while Redis refuses");

  /* Redis answers again: after the down window, calls go back to it */
  refusing = false;
  clock.ms += 61_000;
  const r0 = redisCalls;
  assert.deepEqual(await store.getJSON("k"), { n: 1 }, "read from Redis again");
  assert.ok(redisCalls > r0, "the call went to Redis");
  assert.equal(store.storeDown(), null, "back to normal");
  const put2 = await settingsRoute.PUT(new Request("http://localhost/api/settings", { method: "PUT", headers: { "x-app-password": "pw" }, body: JSON.stringify({ timeZone: "Asia/Ho_Chi_Minh" }) }));
  assert.equal(put2.status, 200, "saves work again");
  const d2 = (await (await digestRoute.GET(req("digest?section=world&lang=en"))).json()) as { storeDown?: boolean };
  assert.equal(d2.storeDown, undefined, "the normal reply");

  /* and a slot that did not run is late, as before */
  const answers = await poke();
  assert.deepEqual([answers.status, (await answers.json()).late.map((x: { slot: string }) => x.slot)], [503, ["b-2120"]]);

  console.log("STORE DOWN OK");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
