/**
 * V_62: limits that hold. What one address may ask, daily limits when requests arrive at the same moment, made-up story ids, guessed
 * passwords, who may sign in, and no text without a length in what a route accepts.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { clock, db, holdClock, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-16T14:00:10Z");
simEnv();
Object.assign(process.env, { AUTH_SECRET: "s", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "s", OWNER_EMAIL: "owner@example.com" });

(async () => {
  const U = await import("../../src/lib/users");
  const RL = await import("../../src/lib/ratelimit");
  const C = await import("../../src/lib/caller");
  const { withUser } = await import("../../src/lib/context");
  U.setSessionResolver(async (r) => (r.headers.get("x-who") ? { user: { email: r.headers.get("x-who"), name: "N" } } : null));
  const from = (ip: string, url = "https://x.test/api/history?section=world", headers: Record<string, string> = {}) => new Request(url, { headers: { "x-real-ip": ip, ...headers } });
  const goOn = holdClock();

  /* ---- one address, all reading routes together */
  const history = await import("../../src/app/api/history/route");
  const me = await import("../../src/app/api/me/route");
  assert.equal((await history.GET(from("1.1.1.1"))).status, 200);
  for (let i = 0; i < 599; i++) assert.equal(C.callerLimited(from("1.1.1.1")), null, `request ${i + 2} of a minute`);
  const at = snap();
  for (const r of [await history.GET(from("1.1.1.1")), await me.GET(from("1.1.1.1", "https://x.test/api/me", { "x-who": "bob@example.com" }))]) {
    assert.equal(r.status, 429, "the 601st in a minute");
    assert.equal(r.headers.get("retry-after"), "50", "until the minute is over");
    assert.equal(r.headers.get("cache-control"), "no-store", "and nobody keeps the refusal");
  }
  assert.equal(since(at).total, 0, "a refused request asks the database nothing");
  assert.equal((await history.GET(from("2.2.2.2"))).status, 200, "another address is not concerned");
  clock.ms += 50_000;
  assert.equal((await history.GET(from("1.1.1.1"))).status, 200, "a new minute");
  // A slow script: under the minute's limit all day long.
  let n = 0;
  for (; n < 20_000; n++) {
    if (n % 500 === 0) clock.ms += 60_000;
    if (C.callerLimited(from("3.3.3.3"))) break;
  }
  assert.equal(n, 10_000, "10,000 a day");

  /* ---- the counter's memory: windows of different lengths, and an end to its size */
  assert.ok(RL.memHit("day", from("4.4.4.4"), 1, 86400).ok);
  for (let i = 0; i < 25_000; i++) RL.memHit("min", from(`10.${i >> 16}.${(i >> 8) & 255}.${i & 255}`), 5, 60);
  // 18,000 of a flood leave no room for older ones: that is the price of an end. With less than that nobody is forgotten.
  assert.ok(RL.memHit("day2", from("4.4.4.4"), 1, 86400).ok);
  clock.ms += 61_000;
  for (let i = 0; i < 15_000; i++) RL.memHit("min", from(`10.${i >> 16}.${(i >> 8) & 255}.${i & 255}`), 5, 60);
  assert.ok(!RL.memHit("day2", from("4.4.4.4"), 1, 86400).ok, "a day's count stays while the minutes before it are cleared away");

  /* ---- a daily limit, asked by many requests at the same moment */
  await withUser("reader-1", async () => {
    const all = await Promise.all(Array.from({ length: 40 }, () => RL.hit("ask", 10)));
    assert.equal(all.filter((x) => x.ok).length, 10, "ten of forty pass");
    assert.deepEqual(await RL.peek("ask", 10), { used: 10, limit: 10, left: 0 });
    const full = snap();
    assert.deepEqual(await RL.hit("ask", 10), { ok: false, used: 10, limit: 10 });
    assert.equal(since(full).total, 0, "a limit that is reached costs no command");
    assert.ok((await RL.hit("ask", 50)).ok, "a higher limit is another question");
  });
  await withUser("reader-2", async () => assert.deepEqual(await RL.hit("ask", 10), { ok: true, used: 1, limit: 10 }, "each reader has their own"));
  const key = [...db.keys()].find((k) => k.startsWith("u:reader-1:rl:ask:"))!;
  assert.ok(db.get(key)?.exp, "and a day's counter ends by itself");

  /* ---- story ids that nobody gave out */
  const P = await import("../../src/lib/stories/page");
  P.resetStoryPages();
  const id = (i: number) => i.toString(16).padStart(12, "0");
  await P.readStory("world", id(0), "en"); // the briefing itself
  const made = snap();
  let refused = 0;
  for (let i = 1; i <= 300; i++) if ((await P.readStory("world", id(i), "en")).kind === "down") refused++;
  assert.equal(refused, 300 - 59, "60 lookups at once, then it waits");
  assert.ok(since(made).total <= 125, `300 made-up addresses cost ${since(made).total} commands`);
  clock.ms += 60_000;
  assert.deepEqual([(await P.readStory("world", id(901), "en")).kind, (await P.readStory("world", id(902), "en")).kind, (await P.readStory("world", id(903), "en")).kind], ["gone", "gone", "down"], "two more a minute");
  assert.equal((await P.readStory("world", id(5), "en")).kind, "gone", "what was looked up is answered from memory");

  /* ---- who may sign in: only an address that Google says is proven */
  const google = { provider: "google" };
  assert.equal(C.provenAddress(google, { email: "a@example.com", email_verified: true }), true);
  for (const p of [{ email: "a@example.com", email_verified: false }, { email: "a@example.com" }, { email: "a@example.com", email_verified: "false" }, { email: null, email_verified: true }, null, undefined]) assert.equal(C.provenAddress(google, p), false, JSON.stringify(p));
  assert.equal(C.provenAddress({ provider: "other" }, { email: "a@example.com", email_verified: true }), false);
  assert.match(readFileSync("src/auth.ts", "utf8"), /signIn: \(\{ account, profile \}\) => provenAddress\(account, profile\)/, "and sign-in asks it");

  /* ---- passwords and the scheduler's secret */
  for (const k of ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"]) delete process.env[k];
  Object.assign(process.env, { APP_PASSWORD: "right one", VIEWER_PASSWORD: "looking", CRON_SECRET: "tick" });
  const A = await import("../../src/lib/auth");
  const role = (ip: string, pw: string) => A.role(from(ip, undefined, { "x-app-password": encodeURIComponent(pw) }));
  assert.equal(role("6.6.6.6", "right one"), "owner");
  assert.equal(role("6.6.6.6", "looking"), "viewer");
  for (let i = 0; i < 100; i++) assert.equal(role("6.6.6.6", "old one"), null);
  assert.equal(role("6.6.6.6", "right one"), "owner", "an open page that asks with an old password again and again counts once");
  for (let i = 0; i < 9; i++) role("6.6.6.6", `guess ${i}`);
  assert.equal(role("6.6.6.6", "right one"), null, "ten different wrong ones: the address waits");
  assert.equal(role("7.7.7.7", "right one"), "owner", "others do not");
  clock.ms += 10 * 60_000;
  assert.equal(role("6.6.6.6", "right one"), "owner", "ten minutes later");
  const tick = (secret: string) => A.isScheduler(from("8.8.8.8", undefined, { authorization: `Bearer ${secret}` }));
  assert.deepEqual(["tick", "tic", "tickk", "", "undefined"].map(tick), [true, false, false, false, false]);
  goOn();

  /* ---- no text without a length in what a route accepts */
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
  let texts = 0;
  for (const f of files("src/app/api").concat("src/lib/interests.ts", "src/lib/portfolio.ts")) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/z\s*\.string\(\)((?:\s*\.\w+\((?:[^()]|\([^()]*\))*\))*)/g)) {
      texts++;
      assert.match(m[1], /\.(max|length|regex)\(/, `${f}: a text of any length is accepted: ${m[0]}`);
    }
    for (const m of src.matchAll(/z\s*\.array\(/g)) assert.match(src.slice(m.index), /^z\s*\.array\([\s\S]*?\)\s*\.max\(/, `${f}: a list of any length`);
  }
  assert.ok(texts >= 15, `${texts} texts looked at`);
  console.log("LIMITS OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
