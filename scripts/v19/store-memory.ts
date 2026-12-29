/**
 * V_56: what this instance's memory answers while Redis refuses, and what it must stop answering afterwards. A value that reached memory only is read
 * from there until a write gets through; then Redis holds the truth again, also when the memory copy is newer.
 */
import assert from "node:assert/strict";
import { clock, db, installClock, simEnv, FAKE_URL, fakeFetch } from "../redis-sim";

installClock("2026-12-18T15:00:00Z");
simEnv();
/** Upstash can refuse writes and answer reads (Dec 21 2026). */
let refuse: "none" | "writes" | "all" = "none";
const READS = /^(get|mget)$/i;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u);
  if (url.startsWith(FAKE_URL) && refuse !== "none") {
    const body = JSON.parse(String(init?.body)) as unknown[];
    const cmd = String(Array.isArray(body[0]) ? body[0][0] : body[0]);
    if (refuse === "all" || !READS.test(cmd)) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded." }), { status: 400 });
  }
  return fakeFetch(u, init);
}) as typeof fetch;
const said: string[] = [];
for (const k of ["warn", "error"] as const) console[k] = (m: unknown) => void said.push(`${k}: ${m}`);

(async () => {
  const S = await import("../../src/lib/store");
  const stored = (k: string) => db.get(k)?.v ?? null;

  /* ---- writes refused, reads answered: this instance reads its own newer copy, one key or many */
  await S.setJSON("a", "old");
  await S.setJSON("b", "old");
  refuse = "writes";
  await S.setJSON("a", "new");
  assert.deepEqual([stored("a"), await S.getJSON("a"), await S.getJSON("b")], ["old", "new", "old"]);
  assert.deepEqual(await S.getMany(["a", "b"]), ["new", "old"]);
  assert.ok(S.storeDown() && !S.readsRefused());

  /* ---- a copy with a lifetime ends with it */
  assert.equal(await S.incrWindow("n", 30), 1);
  assert.equal(await S.getJSON("n"), 1);
  clock.ms += 31_000;
  assert.equal(await S.getJSON("n"), null, "the counter's 30 seconds are over");

  /* ---- a write gets through: Redis answers for every key again */
  refuse = "none";
  await S.setJSON("c", 1);
  assert.equal(await S.getJSON("a"), "old", "the change that never reached Redis is not shown as saved");
  assert.equal(S.storeDown(), null);
  assert.deepEqual(said.map((s) => s.split(":")[0]), ["error", "warn"], "one line when it stops and one when it is back");
  assert.match(said[1], /answers writes again after 31 s/);

  /* ---- what one MGET brought is there when Redis stops, for six hours */
  await S.setJSON("d", { n: 1 });
  S.resetStoreGuard();
  await S.getMany(["d", "never"]);
  refuse = "all";
  assert.deepEqual(await S.getMany(["d", "never"]), [{ n: 1 }, null]);
  clock.ms += 6 * 3600_000 - 1000;
  assert.deepEqual(await S.getJSON("d"), { n: 1 });
  clock.ms += 2000;
  assert.equal(await S.getJSON("d"), null, "six hours old: no longer passed for what is stored");

  /* ---- work that leaves no trace: its own keys stay inside, its use of the models is counted for everybody */
  await S.leaveNoTrace(() => true, async () => {
    await S.setJSON("e", 1);
    await S.setJSON("llm:usage:m", { n: 7 });
    assert.deepEqual([await S.getJSON("e"), await S.incrWindow("w", 60), await S.incrWindow("w", 60)], [1, 1, 2]);
  });
  assert.equal(await S.getJSON("e"), null);
  assert.deepEqual(await S.getJSON("llm:usage:m"), { n: 7 });
  await S.leaveNoTrace(() => true, async () => assert.deepEqual(await S.getJSON("llm:usage:m"), { n: 7 }, "the next one sees it"));
  console.log("STORE MEMORY OK");
})().catch((e) => (console.log(e), process.exit(1)));
