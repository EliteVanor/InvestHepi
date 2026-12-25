/**
 * V_48: the minute in which Redis comes back. Reads still rest, writes get through already. A list that was read blind ("nothing there")
 * and saved with one new entry would replace everything: every account, every setting, the whole track record.
 */
import assert from "node:assert/strict";
import { clock, db, fakeFetch, installClock, simEnv } from "../redis-sim";

simEnv();
installClock("2026-12-24T08:00:00Z");
let refusing = false;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => (refusing ? Response.json({ error: "ERR max requests limit exceeded" }, { status: 400 }) : fakeFetch(u, init))) as typeof fetch;

(async () => {
  const { getJSON, getMany, resetStoreGuard, setJSON, withMemo, lostWrites } = await import("../../src/lib/store");
  const { listUsers, touchUser } = await import("../../src/lib/users");
  const comesBack = async (act: () => Promise<unknown>) => {
    resetStoreGuard(); // a server that has just started
    refusing = true;
    await getJSON("anything");
    clock.ms += 10_000;
    refusing = false;
    await act();
  };
  const raw = (key: string) => JSON.parse(db.get(key)!.v);

  /* ---- accounts: one visitor in that minute */
  for (const n of ["a", "b", "c"]) await touchUser({ uid: n, email: `${n}@example.com` } as never);
  assert.equal((await listUsers()).length, 3);
  await comesBack(() => touchUser({ uid: "d", email: "d@example.com" } as never));
  assert.equal(raw("users").length, 3, "the other accounts are still there");
  await touchUser({ uid: "d", email: "d@example.com" } as never);
  assert.equal(raw("users").length, 4, "and the next visit is written");

  /* ---- every list that grows by reading and saving it back */
  const LISTS = ["settings", "u:abc:settings", "u:abc:interests", "portfolio", "u:abc:chats", "calls:world", "calls", "u:abc:alerts:settings", "alerts:pending", "mail:subs", "reports:2026-12-24", "corrections", "threads:vn", "said:us:2026-12-24:vi", "digest:us:en:history"];
  for (const key of LISTS) {
    resetStoreGuard();
    await setJSON(key, ["old"]);
    let lost = false;
    await comesBack(() =>
      withMemo(async () => {
        const [had] = await getMany<string[]>([key]);
        await setJSON(key, [...(had ?? []), "new"]);
        lost = lostWrites();
      }),
    );
    assert.deepEqual(raw(key), ["old"], key);
    assert.ok(lost, `${key}: the reader is told`);
  }

  /* ---- a value written whole is still saved through such a minute, and so is a list that nobody read blind */
  await setJSON("digest:us:en", { v: 1 });
  await comesBack(async () => {
    await getJSON("digest:us:en");
    await setJSON("digest:us:en", { v: 2 });
  });
  assert.deepEqual(raw("digest:us:en"), { v: 2 });
  await comesBack(() => setJSON("portfolio", ["whole"]));
  assert.deepEqual(raw("portfolio"), ["whole"]);
  console.log("v48 blind write OK");
  process.exit(0);
})();
