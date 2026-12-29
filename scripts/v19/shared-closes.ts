/**
 * V_55: the year of daily closes behind /week, /today and /day is read once for all instances every 3 hours, after a reply and never before it, asks only for the columns it
 * uses, and an answer with a hole in it is never kept.
 */
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { fakeFetch, installClock, simEnv, clock } from "../redis-sim";

(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage = AsyncLocalStorage;
installClock("2026-12-22T09:00:00Z");
simEnv();
const HOUR = 3600_000;
const shelf = new Map<string, unknown>();
let cacheBroken = false;
(globalThis as { __incrementalCache?: unknown }).__incrementalCache = {
  isOnDemandRevalidate: false,
  generateSimpleCacheKey: async (k: string) => k,
  get: async (k: string) => {
    if (cacheBroken) throw new Error("cache away");
    return shelf.has(k) ? { value: structuredClone(shelf.get(k)), isStale: false } : null;
  },
  set: async (k: string, v: unknown) => {
    if (cacheBroken) throw new Error("cache away");
    shelf.set(k, structuredClone(v));
  },
};
let tables: string[] = [];
let hole = false;
let wait: Promise<void> | null = null;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = decodeURIComponent(String(input instanceof Request ? input.url : input));
  if (/\/(stock_prices|currencies|commodities)\?/.test(url)) {
    tables.push(url);
    if (wait && url.includes("fields=")) await wait;
    const codes = url.match(/code:([^~]+)/)![1].split(",");
    const world = url.includes("fields=");
    const rows = codes.slice(hole && world ? 1 : 0).flatMap((code) =>
      Array.from({ length: 200 }, (_, i) => {
        const date = new Date(clock.ms - (i + 1) * 86_400_000).toISOString().slice(0, 10);
        return url.includes("/stock_prices") ? { code, date, open: 100, high: 101, low: 99, close: 100 + (i % 7), adClose: 100, nmVolume: 5 } : { code, tradingDate: date, closePrice: 50 + (i % 5) };
      }),
    );
    return Response.json({ data: rows });
  }
  return fakeFetch(input, init);
}) as typeof fetch;

(async () => {
  const R = await import("../../src/lib/today/read");
  const W = await import("../../src/lib/week/read");
  const M = await import("../../src/lib/worldmarket");
  const { settleBackground } = await import("../../src/lib/background");
  /** What a fresh instance knows: nothing. */
  const fresh = () => (R.clearToday(), W.clearWeeks(), M.clearWorldCache(), (tables = []));
  const week = () => W.weekData("2026-12-14", "vi", new Date(clock.ms));

  const first = await week();
  assert.ok(first.moves.length >= 9 && first.prices.length >= 2, JSON.stringify([first.moves.length, first.prices.length]));
  assert.ok(tables.length > 0);
  for (const u of tables.filter((x) => /S&P500|GEN1ST|USD_/.test(x))) assert.match(u, /&fields=code,(date|tradingDate),/, "only the columns it reads");

  fresh();
  assert.deepEqual((await week()).moves, first.moves, "a second instance shows the same");
  assert.deepEqual(tables.filter((u) => /S&P500,|GEN1ST|USD_/.test(u)), [], "and asks the source for no table");

  /* a new block: nobody waits for the source, not even when it never answers; the read follows the reply */
  clock.ms += 3 * HOUR;
  fresh();
  let answer = () => {};
  wait = new Promise<void>((r) => (answer = r));
  assert.equal((await week()).moves.length, first.moves.length, "the copy of the block before, at once");
  answer();
  wait = null;
  await settleBackground();
  assert.ok(tables.some((u) => u.includes("S&P500,")), "read again after the reply");
  fresh();
  await week();
  assert.deepEqual(tables.filter((u) => /S&P500,|GEN1ST|USD_/.test(u)), [], "and kept for the others");

  /* one index is missing from the answer: not kept, so the next instance asks again */
  clock.ms += 3 * HOUR;
  hole = true;
  fresh();
  await week();
  await settleBackground();
  hole = false;
  fresh();
  assert.equal((await week()).moves.length, first.moves.length);
  await settleBackground();
  assert.ok(tables.some((u) => u.includes("S&P500,")));

  /* nobody came for a day: a copy that old is not shown, the page waits for the source */
  clock.ms += 24 * HOUR;
  fresh();
  await week();
  assert.ok(tables.some((u) => u.includes("S&P500,")));

  /* the shelf is away: as before */
  cacheBroken = true;
  clock.ms += 3 * HOUR;
  fresh();
  assert.equal((await week()).moves.length, first.moves.length);
  console.log("SHARED CLOSES OK");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
