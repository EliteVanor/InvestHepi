/**
 * V_62: deleting a reader. The routes themselves fill the store for two readers; then one is deleted, and no key and no value may still hold
 * their id, their address, their words or their holdings, while everything of the other reader and of everybody is the same, byte for byte.
 */
import assert from "node:assert/strict";
import { db, installClock, simEnv } from "../redis-sim";

installClock("2026-12-16T14:00:00Z");
simEnv();
Object.assign(process.env, { AUTH_SECRET: "s", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "s", OWNER_EMAIL: "owner@example.com" });

const A = "zebra.reader@example.com";
const B = "bob@example.com";

(async () => {
  const U = await import("../../src/lib/users");
  const store = await import("../../src/lib/store");
  const { withUser } = await import("../../src/lib/context");
  const { currentInterestSet } = await import("../../src/lib/interests");
  const { forgetReader } = await import("../../src/lib/forget");
  const { settleBackground } = await import("../../src/lib/background");
  const { runMorningMail } = await import("../../src/lib/morning-mail");
  const { hit } = await import("../../src/lib/ratelimit");
  U.setSessionResolver(async (r) => (r.headers.get("x-who") ? { user: { email: r.headers.get("x-who"), name: r.headers.get("x-who")!.split("@")[0] } } : null));
  const send = async (who: string, route: string, method: string, body?: unknown) => {
    const m = (await import(`../../src/app/api/${route.split("?")[0]}/route`)) as Record<string, (r: Request) => Promise<Response>>;
    const res = await m[method](new Request(`https://x.test/api/${route}`, { method, headers: { "x-who": who }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
    await res.text();
    await settleBackground();
    return res.status;
  };
  const { DEFAULT_ALERTS } = await import("../../src/lib/alerts");
  const fill = async (who: string, word: string, ticker: string) => {
    assert.equal(await send(who, "me", "GET"), 200);
    assert.equal(await send(who, "interests", "PUT", [{ id: word, name: `${word} words`, query: `${word} query`, tickers: [ticker] }]), 200);
    assert.equal(await send(who, "settings", "PUT", { briefingLanguage: "vi", deviceZone: "Asia/Ho_Chi_Minh" }), 200);
    assert.equal(await send(who, "portfolio", "PUT", [{ symbol: ticker, shares: 1234.5, cost: 1 }]), 200);
    assert.equal(await send(who, "alerts", "PUT", { ...DEFAULT_ALERTS, email: who, enabled: true }), 200);
    assert.equal(await send(who, "news?section=interests", "GET"), 200);
    assert.equal(await send(who, "ask", "POST", { question: `${word} question?` }), 200);
    await withUser(U.uidFor(who), () => hit("ask", 60));
    const { hash } = await withUser(U.uidFor(who), currentInterestSet);
    await store.setJSON(`calls:${hash}`, [{ id: `2026-12-15:${ticker}:d`, date: "2026-12-15", interest: `${word} words`, ticker, direction: "up", action: "HOLD", confidence: 60, provider: "groq", madeAt: "2026-12-15T13:00:00Z" }]);
    await store.setJSON(`pred:ib:${hash}:us`, { items: [`${word} reason`] });
    return hash;
  };
  await U.touchUser({ uid: "owner", email: "owner@example.com", admin: true });
  const hashA = await fill(A, "zebra", "ZBRA");
  const hashB = await fill(B, "bobcat", "CAT");
  await runMorningMail(new Date("2026-12-17T00:05:00Z")); // 07:05 in Hanoi: `mail:sent` gets its lines
  // More keys than one part of a scan holds, around the reader's own.
  for (let i = 0; i < 2500; i++) await store.setJSON(`filler:${i}`, i);
  await withUser(U.uidFor(A), async () => store.setJSON(`u:${U.uidFor(A)}:later-key`, "zebra, in a key that nobody listed anywhere"));

  const uidA = U.uidFor(A);
  const traces = (uid: string, hash: string, words: RegExp) => [...db].filter(([k, v]) => k.includes(uid) || k.includes(hash) || v.v.includes(uid) || v.v.includes(hash) || words.test(v.v)).map(([k]) => k).sort();
  // A scheduler record names a list by its number only, which says nothing without the list itself.
  const wordsA = /zebra|zbra/i;
  const had = traces(uidA, hashA, wordsA);
  for (const k of ["users", "mail:subs", "mail:sent", "news:active", `ib:${hashA}`, `calls:${hashA}`, `u:${uidA}:portfolio`, `u:${uidA}:chats`, `u:${uidA}:alerts:settings`, `u:${uidA}:later-key`]) assert.ok(had.includes(k), `the reader stands in ${k}: ${had.join(", ")}`);

  const all = () => new Map([...db].map(([k, v]) => [k, v.v]));
  const before = all();
  const plan = await forgetReader(A);
  assert.deepEqual(all(), before, "without --yes nothing changes");
  assert.ok(plan.known && !plan.sharedSet);
  assert.deepEqual(plan.lists, ["users", "mail:subs", "mail:sent", "news:active"]);

  const done = await forgetReader(` ${A.toUpperCase()} `, true); // as somebody writes it in an email
  assert.deepEqual(done, plan, "what it said is what it does");
  // Two caches of prices and dates are kept by their tickers, for whoever asks next. They name nobody and end by themselves within hours.
  const rest = traces(uidA, hashA, wordsA);
  assert.deepEqual(rest.filter((k) => !/^(market|calendar):[0-9a-f]{12}$/.test(k)), [], "no trace is left");
  for (const k of rest) {
    const { v, exp } = db.get(k)!;
    assert.ok(exp && exp - Date.now() <= 12 * 3600_000, `${k} ends within 12 hours`);
    assert.ok(!v.includes(uidA) && !/zebra/i.test(v), `${k} has tickers, no reader and no words`);
  }
  assert.deepEqual(await forgetReader(A), { uid: uidA, known: false, keys: [], lists: [], sharedSet: true }, "a second time there is nothing");
  // Everything else is what it was; the four lists lost one line each.
  const after = all();
  for (const [k, v] of before) {
    if (plan.keys.includes(k)) continue;
    if (!plan.lists.includes(k)) assert.equal(after.get(k), v, `${k} is untouched`);
  }
  assert.equal(after.size, before.size - plan.keys.length);
  const line = (m: Map<string, string>, k: string, id: string) => JSON.stringify(k === "users" ? JSON.parse(m.get(k)!).find((u: { uid: string }) => u.uid === id) : JSON.parse(m.get(k)!)[id]);
  for (const [k, id] of [["users", U.uidFor(B)], ["users", "owner"], ["mail:subs", U.uidFor(B)], ["mail:sent", U.uidFor(B)], ["news:active", hashB]]) {
    assert.ok(line(before, k, id), `${k} has ${id}`);
    assert.equal(line(after, k, id), line(before, k, id), `${k}: ${id} stays`);
  }

  // Somebody else follows the same words and tickers: what was written for both stays, the reader's own goes.
  const C = "carla@example.com";
  await fill(C, "bobcat", "CAT");
  const both = await forgetReader(C, true);
  assert.equal(both.sharedSet, true);
  assert.ok(db.has(`ib:${hashB}`) && db.has(`calls:${hashB}`) && JSON.parse(db.get("news:active")!.v)[hashB], "Bob keeps his briefing");
  assert.ok(![...db.keys()].some((k) => k.startsWith(`u:${U.uidFor(C)}:`)));

  await assert.rejects(forgetReader("Owner@Example.com", true), /owner/, "never the owner's: those keys are the site's own");
  // A database that refuses is no "nothing found".
  const sim = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: "ERR max requests limit exceeded" }), { status: 400 })) as typeof fetch;
  await assert.rejects(forgetReader(B, true), "refusing: it says so");
  globalThis.fetch = sim;
  store.resetStoreGuard();
  assert.ok(db.has(`u:${U.uidFor(B)}:portfolio`));
  console.log("FORGET OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
