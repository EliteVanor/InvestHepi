/**
 * V_51: "cannot be read" is not "you have none". On Dec 25 the database refused for a minute, answered for a minute, and so on. A form filled
 * from a refused read and saved after it would replace a reader's real holdings, interests or followed stories with an empty list, and the
 * track record would say that there are no calls. A signed-in reader gets an error instead, a visitor keeps the defaults, and the public
 * records say `down`.
 */
import assert from "node:assert/strict";
import { fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

installClock("2026-12-25T15:00:00Z");
simEnv();
let refusing = false;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (refusing && url.startsWith(FAKE_URL)) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500000." }), { status: 400 });
  return fakeFetch(input, init);
}) as typeof fetch;

type Get = (req: Request) => Promise<Response>;
const PUT = (path: string, body: unknown) => new Request(`http://localhost/api/${path}`, { method: "PUT", headers: { "x-app-password": "pw" }, body: JSON.stringify(body) });
const ask = async (get: Get, path: string) => {
  const res = await get(new Request(`http://localhost/api/${path}`, { headers: { "x-app-password": "pw" } }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
};

(async () => {
  const store = await import("../../src/lib/store");
  const users = await import("../../src/lib/users");
  const portfolio = await import("../../src/app/api/portfolio/route");
  const interests = await import("../../src/app/api/interests/route");
  const settings = await import("../../src/app/api/settings/route");
  const alerts = await import("../../src/app/api/alerts/route");
  const chats = await import("../../src/app/api/chats/route");
  const track = await import("../../src/app/api/track/route");
  const history = await import("../../src/app/api/history/route");
  const predictions = await import("../../src/app/api/predictions/route");
  const OWN: [string, Get][] = [["portfolio", portfolio.GET], ["interests", interests.GET], ["settings", settings.GET], ["alerts", alerts.GET], ["chats", chats.GET]];
  const PUBLIC: [string, Get][] = [["track?section=us", track.GET], ["history?section=us", history.GET], ["predictions?section=us&lang=en", predictions.GET]];
  const fresh = () => store.resetStoreGuard(); // a server that has just started: nothing in memory

  /* ---- the owner of a private site */
  process.env.APP_PASSWORD = "pw";
  assert.equal((await portfolio.PUT(PUT("portfolio", [{ symbol: "FPT.VN", shares: 100, cost: 90 }]))).status, 200);

  fresh();
  for (const [path, get] of [...OWN, ...PUBLIC]) {
    const r = await ask(get, path);
    assert.equal(r.status, 200, `${path}: a reader who really has nothing gets that answer`);
    assert.equal(r.body.down, undefined, path);
  }
  refusing = true;
  for (const [path, get] of OWN) {
    fresh();
    assert.deepEqual(await ask(get, path), { status: 503, body: { error: "unread" } }, `${path}: refused, so not "none"`);
  }
  for (const [path, get] of PUBLIC) {
    fresh();
    const r = await ask(get, path);
    assert.equal(r.status, 200, path);
    assert.equal(r.body.down, true, `${path}: says that it cannot be read`);
  }
  fresh();
  assert.equal((await track.GET(new Request("http://localhost/api/track?section=us&format=csv", { headers: { "x-app-password": "pw" } }))).status, 503, "no empty file");

  /* ---- what this server read before the refusal is still the reader's own */
  refusing = false;
  fresh();
  await ask(portfolio.GET, "portfolio");
  refusing = true;
  await store.getJSON("anything");
  const kept = await ask(portfolio.GET, "portfolio");
  assert.equal(kept.status, 200);
  assert.equal((kept.body.holdings as unknown[]).length, 1, "the copy in memory");

  /* ---- a public site: the visitor keeps the defaults, the account does not */
  delete process.env.APP_PASSWORD;
  Object.assign(process.env, { AUTH_SECRET: "x", AUTH_GOOGLE_ID: "x", AUTH_GOOGLE_SECRET: "x" });
  let who: { user: { email: string; name: string } } | null = null;
  users.setSessionResolver(async () => who as never);
  for (const [path, get] of [["interests", interests.GET], ["settings", settings.GET]] as [string, Get][]) {
    fresh();
    assert.equal((await ask(get, path)).status, 200, `${path}: a visitor owns nothing`);
  }
  who = { user: { email: "a@example.com", name: "A" } };
  for (const [path, get] of OWN) {
    fresh();
    assert.deepEqual(await ask(get, path), { status: 503, body: { error: "unread" } }, `${path}: an account`);
  }
  refusing = false;
  fresh();
  for (const [path, get] of OWN) assert.equal((await ask(get, path)).status, 200, `${path}: back`);
  console.log("v51 unread OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
