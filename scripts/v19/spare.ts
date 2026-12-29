/**
 * V_50, on since V_52: briefings while the database is away. `BRIEFINGS_WITHOUT_DATABASE=0` turns them off. Else: a reader gets the plain
 * headlines at once, one briefing is written after the reply, everybody reads the same one for 6 hours, a second process does not write another, nothing reaches the
 * database, and it stays on the page until the database holds a fresh one. A refusing AI and a broken cache leave the plain headlines.
 */
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { clock, db, fakeFetch, FAKE_URL, installClock, simEnv } from "../redis-sim";

// Next's server sets this before it loads anything.
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage = AsyncLocalStorage;
installClock("2026-12-18T15:00:00Z");
simEnv();
delete process.env.APP_PASSWORD;
process.env.BRIEFINGS_WITHOUT_DATABASE = "0";
const HOUR = 3600_000;
let refusing = true;
let aiRefuses = false;
let backMidway = false;
let redisWrites = 0;
let ai: number = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) {
    if (refusing) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500000." }), { status: 400 });
    if (/"(set|incrby|incr|del|eval)"/i.test(String(init?.body))) redisWrites++;
  }
  if (/api\.groq\.com|generativelanguage/.test(url)) {
    ai++;
    if (backMidway) refusing = false;
    if (aiRefuses) return new Response(JSON.stringify({ error: { message: "over capacity" } }), { status: 503 });
  }
  return fakeFetch(input, init);
}) as typeof fetch;

/** Next's data cache as `unstable_cache` calls it, shared by all "processes" of this test. */
const shelf = new Map<string, unknown>();
let cacheBroken = false;
let cacheDeaf = false;
(globalThis as { __incrementalCache?: unknown }).__incrementalCache = {
  isOnDemandRevalidate: false,
  generateSimpleCacheKey: async (k: string) => k,
  get: async (k: string) => {
    if (cacheBroken) throw new Error("cache away");
    return shelf.has(k) ? { value: structuredClone(shelf.get(k)), isStale: false } : null;
  },
  set: async (k: string, v: unknown) => {
    if (cacheBroken) throw new Error("cache away");
    if (!cacheDeaf) shelf.set(k, structuredClone(v));
  },
};
const quiet = console.error;
console.error = (...a: unknown[]) => void (/no briefing after|store:|AI|stories/.test(String(a[0])) || quiet(...a));
console.warn = () => {};

(async () => {
  const store = await import("../../src/lib/store");
  const { spareBriefing, sectionNow, SPARE_EVERY_MS, forgetRead: forgetSpareReads } = await import("../../src/lib/spare");
  const { writeSpare, spareIn, forgetSpare, spareClock, SPARE_REQUESTS, SPARE_TR_REQUESTS } = await import("../../src/lib/spare-write");
  const { readStoryPage, resetStoryPages } = await import("../../src/lib/stories/page");
  const digestRoute = await import("../../src/app/api/digest/route");
  spareClock.settleMs = 0;
  const get = async (section: string, lang = "en") => (await (await digestRoute.GET(new Request(`http://localhost/api/digest?section=${section}&lang=${lang}`))).json()) as { digest: import("../../src/lib/types").Digest; paused?: boolean; storeDown?: boolean };
  const newProcess = () => (forgetSpare(), resetStoryPages(), store.resetStoreGuard());
  const down = async () => (await store.getJSON("x"), assert.ok(store.storeDown()));

  /* turned off: no AI and nothing kept */
  await down();
  assert.equal(await writeSpare("vn", clock.ms), "off");
  assert.ok((await get("vn")).paused);
  assert.deepEqual([ai, shelf.size], [0, 0]);

  /* on without a word about it (V_52): the first reader gets the plain headlines at once, the briefing is written after that */
  delete process.env.BRIEFINGS_WITHOUT_DATABASE;
  const first = await get("vn");
  assert.ok(first.paused && first.digest.provider === "rules" && first.digest.plainStories?.length, "nobody waits for AI");
  assert.ok(!ai);
  assert.equal(await writeSpare("vn", clock.ms), "written");
  const cost = ai;
  assert.ok(cost === 1, `one request to a model for a briefing: ${cost}`);

  /* everybody reads it: an AI card, marked as one without a memory */
  const vn = await get("vn", "vi");
  assert.ok(!vn.paused && vn.storeDown && vn.digest.noMemory && vn.digest.provider !== "rules");
  const cards = vn.digest.stories!;
  assert.ok(cards.length >= 3 && cards.every((c) => c.what && c.why), "cards that say what happened and why");
  assert.ok(cards.every((c) => !c.thread && !c.earlier && !c.fixes), "no steps, nothing earlier, no corrections");
  const page = await readStoryPage("vn", cards[0].id, "vi", clock.ms);
  assert.ok(page.kind === "ok" && page.view.current && page.view.card.what === cards[0].what, "its story opens on its own page");

  /* once in 6 hours, whoever asks: at once, in another process, at the end of the time, across two turns of the clock */
  assert.equal(await writeSpare("vn", clock.ms), "kept");
  newProcess();
  await down();
  assert.equal(await writeSpare("vn", clock.ms), "kept", "another process sees the same one");
  assert.equal((await spareBriefing("vn", clock.ms))?.generatedAt, vn.digest.generatedAt);
  assert.equal(await writeSpare("vn", clock.ms + SPARE_EVERY_MS - 60_000), "kept", "15:00 + 5:59 is in the next turn, but too early");
  assert.equal(ai, cost);
  assert.equal(await writeSpare("vn", clock.ms + SPARE_EVERY_MS), "written");
  assert.equal(ai, cost + 1);
  assert.ok(await spareBriefing("vn", clock.ms + 17 * HOUR), "shown for up to 12 hours");
  assert.equal(await spareBriefing("vn", clock.ms + 19 * HOUR), null, "after that the plain headlines say more");

  /* two sections are two briefings; ten readers at the same moment are one */
  const before = ai;
  assert.deepEqual([...new Set(await Promise.all(Array.from({ length: 10 }, () => writeSpare("us", clock.ms))))], ["written"]);
  assert.equal(ai, before + 1);

  /* a translation: once for all readers of a language, counted against the reader's day */
  let counted = 0;
  const spend = async () => ++counted > 0;
  const written = (await spareBriefing("us", clock.ms))!;
  assert.equal(written.language, "en");
  const de = (await spareIn("us", "de", spend, clock.ms))!;
  assert.ok(de.language === "de" && de.translatedFrom === "en" && de.noMemory && de.stories![0].what !== written.stories![0].what);
  const afterDe = ai;
  newProcess();
  await down();
  assert.equal((await spareIn("us", "de", spend, clock.ms))!.stories![0].what, de.stories![0].what);
  assert.equal((await get("us", "de")).digest.language, "de");
  assert.deepEqual([ai, counted], [afterDe, 1], "read from the shelf, nothing spent");
  assert.equal((await spareIn("us", "fr", async () => false, clock.ms))!.language, "en", "over the reader's limit: as written");
  assert.equal(ai, afterDe);
  assert.equal((await spareIn("us", "fr", spend, clock.ms))!.language, "fr", "the next reader is not blocked by the one who was over the limit");
  const afterFr = ai;

  /* AI refuses: the plain headlines stay, one more try after half an hour, then rest until the next turn */
  aiRefuses = true;
  assert.equal(await writeSpare("world", clock.ms), "failed");
  const tried = ai;
  assert.equal(await writeSpare("world", clock.ms + 60_000), "claimed");
  assert.equal(ai, tried);
  assert.ok((await get("world")).paused, "the plain headlines");
  newProcess();
  await down();
  assert.equal(await writeSpare("world", clock.ms + 31 * 60_000), "failed");
  const twice = ai;
  assert.equal(await writeSpare("world", clock.ms + 90 * 60_000), "spent");
  assert.equal(ai, twice);
  assert.ok(ai - tried <= SPARE_REQUESTS && tried - afterFr <= SPARE_REQUESTS);

  /* V_56: every claim is lost each time (many servers, a shelf that forgets): one process still stops at its allowance, and has a new one next turn */
  newProcess();
  await down();
  const all: number = ai;
  const turns = async (at: number) => {
    const said = new Set<string>();
    for (let i = 0; i < 12; i++) for (const s of ["vn", "us", "world"] as const) shelf.clear(), said.add(await writeSpare(s, at));
    return [...said];
  };
  assert.deepEqual(await turns(clock.ms), ["failed", "spent"]);
  assert.equal(ai - all, SPARE_REQUESTS);
  await turns(clock.ms + SPARE_EVERY_MS);
  assert.equal(ai - all, 2 * SPARE_REQUESTS);
  aiRefuses = false;
  shelf.clear();
  newProcess();
  await down();
  assert.equal(await writeSpare("us", clock.ms), "written");
  const [text, value] = [...shelf].find(([k]) => !k.includes("claim"))!;
  const beforeTr: number = ai;
  aiRefuses = true;
  for (let i = 0; i < 60; i++) shelf.clear(), shelf.set(text, value), forgetSpareReads(), await spareIn("us", "ko", spend, clock.ms).catch(() => null);
  assert.ok(ai - beforeTr > 0 && ai - beforeTr <= SPARE_TR_REQUESTS, `${ai - beforeTr} requests for translations`);
  aiRefuses = false;

  /* the cache fails or forgets everything: no AI at all, and readers still get their headlines */
  for (const way of ["broken", "deaf"]) {
    shelf.clear();
    newProcess();
    await down();
    cacheBroken = way === "broken";
    cacheDeaf = way === "deaf";
    const was: number = ai;
    for (let i = 0; i < 5; i++) assert.equal(await writeSpare("vn", clock.ms + i), "claimed", way);
    assert.equal(ai, was, `${way}: nothing is spent when nothing can be kept`);
    assert.ok((await get("vn")).digest.plainStories?.length);
  }
  cacheBroken = cacheDeaf = false;

  /* the database answers again while the briefing is being written: it is finished, and no trace of it reaches the database */
  shelf.clear();
  newProcess();
  await down();
  const keys = [...db.keys()].sort();
  redisWrites = 0;
  backMidway = true;
  assert.equal(await writeSpare("vn", clock.ms), "written");
  assert.equal(refusing, false);
  assert.deepEqual([redisWrites, [...db.keys()].sort()], [0, keys], "nothing was written");
  store.resetStoreGuard();

  /* it answers for some minutes and holds only an old briefing (Dec 25 on the live site): the cards stay, and no new one is written */
  assert.equal(await store.getJSON("x"), null);
  assert.equal(store.storeDown(), null);
  const kept = (await spareBriefing("vn", clock.ms))!;
  const stored = async (hoursAgo: number) => {
    const { noMemory: _, ...d } = structuredClone(kept);
    const generatedAt = new Date(clock.ms - hoursAgo * HOUR).toISOString();
    await store.setJSON("digest:vn:en", { ...d, generatedAt });
    return generatedAt;
  };
  await stored(200);
  ai = 0;
  const between = await store.withMemo(() => get("vn", "vi"));
  assert.ok(between.digest.noMemory && !between.paused && !between.storeDown, "the cards do not blink away");
  assert.ok((await store.withMemo(() => sectionNow("vn", "vi", clock.ms)))?.noMemory);
  assert.equal(await writeSpare("vn", clock.ms + 7 * HOUR), "off", "the timetable writes the next one");

  /* a fresh one in the database: the normal way */
  const fresh = await stored(1);
  const back = await store.withMemo(() => get("vn", "vi"));
  assert.ok(!back.digest.noMemory && back.digest.generatedAt === fresh);
  assert.ok(!(await store.withMemo(() => sectionNow("vn", "vi", clock.ms)))?.noMemory, "also for the translate route and the story pages");
  assert.equal(ai, 0);
  console.log("SPARE OK");
  process.exit(0);
})().catch((e) => {
  quiet(e);
  process.exit(1);
});
