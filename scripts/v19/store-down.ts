/**
 * V_25: when Redis refuses (Upstash's free monthly limit ran out on Dec 16 2026 and every route answered
 * 500 for days), the site keeps serving: reads fall back to this instance's memory, the World briefing
 * is the rule-based copy built from live headlines, the headline list is fetched live, status answers,
 * the tick spends nothing (no AI, no grading, no emails) and no model is called. When Redis answers
 * again, everything goes back to normal.
 */
import assert from "node:assert/strict";
import { clock, fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

installClock("2026-12-18T15:00:00Z");
simEnv();

let refusing = false;
let redisCalls = 0;
let aiCalls = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) {
    redisCalls++;
    // What Upstash answers once the monthly allowance is used up.
    if (refusing) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500000." }), { status: 400 });
  }
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) aiCalls++;
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const store = await import("../../src/lib/store");
  const S = await import("../../src/lib/scheduler");
  const M = await import("../../src/lib/llm/models");
  const digestRoute = await import("../../src/app/api/digest/route");
  const newsRoute = await import("../../src/app/api/news/route");
  const statusRoute = await import("../../src/app/api/status/route");
  const req = (p: string) => new Request(`http://localhost/api/${p}`);

  /* healthy: a stored value reads back, nothing is down */
  await store.setJSON("k", { n: 1 });
  assert.deepEqual(await store.getJSON("k"), { n: 1 });
  assert.equal(store.storeDown(), null);

  /* Redis starts refusing */
  refusing = true;
  assert.deepEqual(await store.getJSON("k"), { n: 1 }, "a value this instance read is served from memory");
  assert.ok(store.storeDown(), "the refusal is noticed");
  const before = redisCalls;
  await store.getJSON("k");
  await store.setJSON("k2", 5);
  assert.equal(redisCalls, before, "while marked down, no call goes to Redis");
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

  const n = await newsRoute.GET(req("news?section=vn"));
  assert.equal(n.status, 200, "the headline list answers");
  const nj = (await n.json()) as { at: string | null; items: unknown[] };
  assert.ok(nj.items.length > 0 && nj.at, "fetched live");
  const firstAt = nj.at;
  clock.ms += 5 * 60_000;
  const n2 = (await (await newsRoute.GET(req("news?section=vn"))).json()) as { at: string };
  assert.equal(n2.at, firstAt, "kept 15 minutes, not fetched on every request");

  const st = await statusRoute.GET(req("status?schedule=1"));
  assert.equal(st.status, 200, "status answers");
  const sj = (await st.json()) as { storeDown: string | null };
  assert.ok(sj.storeDown, "and says since when Redis refuses");
  assert.ok(!JSON.stringify(sj).includes("max requests"), "the cause stays in the server log");

  /* nothing is spent while down */
  const ai0 = aiCalls;
  const tick = await S.runTick({ sleep: async () => {} });
  assert.ok(tick.storeDown, `the tick does nothing: ${JSON.stringify(tick)}`);
  assert.ok(!tick.unit && !tick.graded && !tick.headlines);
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
  const d2 = (await (await digestRoute.GET(req("digest?section=world&lang=en"))).json()) as { storeDown?: boolean };
  assert.equal(d2.storeDown, undefined, "the normal reply");

  console.log("STORE DOWN OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
