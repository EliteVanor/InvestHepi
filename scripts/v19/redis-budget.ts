/**
 * V_23: Redis commands stay inside the free plan (500K a month; target 12K a day). A fake Upstash counts
 * every billed command (MGET = one command) while a whole weekday runs: pokes, chained ticks, AI units
 * with mocked replies, ~100 stories per section, and one reader's open tab. Before V_23 the same day cost
 * ~31.5K commands, ~23K of them story-card GETs from the big-story check; after it, ~4.3K.
 * Also pins the cheap paths one by one: the memo, MGET reads, an idle tick, the big-story check,
 * predictions, the schedule report, the meter.
 */
import assert from "node:assert/strict";
import { clock, counts, db, installClock, simEnv, simulateDay, snap, since, top } from "../redis-sim";

installClock("2026-12-16T00:00:00Z");
simEnv();

(async () => {
  const store = await import("../../src/lib/store");
  const TT = await import("../../src/lib/timetable");
  const used = async (fn: () => Promise<unknown>) => {
    const s = snap();
    await fn();
    return since(s).total;
  };

  /* ---------------- the memo and MGET */
  await store.setJSON("a", { n: 1 });
  await store.setJSON("b", 2);
  assert.equal(await used(() => store.getJSON("a").then(() => store.getJSON("a"))), 2, "outside a memo every read is a command");
  assert.equal(await used(() => store.withMemo(async () => {
    await store.getJSON("a");
    await store.getJSON("a");
    await store.getJSON("missing");
    await store.getJSON("missing");
  })), 2, "inside a memo a key (found or missing) is read once");
  assert.equal(await used(() => store.withMemo(async () => {
    await store.setJSON("a", { n: 5 });
    assert.deepEqual(await store.getJSON("a"), { n: 5 }, "a write updates the memo");
  })), 1, "the read after a write is free");
  assert.equal(await used(() => store.withMemo(async () => {
    const v = (await store.getJSON<{ n: number }>("a"))!;
    v.n = 99; // a caller changing what it got must not change the memo
    assert.deepEqual(await store.getJSON("a"), { n: 5 });
  })), 1);
  assert.equal(await used(() => store.withMemo(async () => {
    await store.getJSON("a");
    await store.noMemo(() => store.getJSON("a"));
  })), 2, "noMemo reads past the memo (polling for another instance's write)");
  assert.equal(await used(async () => assert.deepEqual(await store.getMany(["a", "b", "nope", "a"]), [{ n: 5 }, 2, null, { n: 5 }])), 1, "getMany is one MGET, order kept, missing = null");
  assert.equal(await used(() => store.withMemo(async () => {
    await store.prefetch(["a", "b"]);
    await store.getJSON("a");
    await store.getJSON("b");
  })), 1, "prefetch loads the memo in one MGET");
  assert.equal(await used(() => store.prefetch(["a", "b"])), 0, "prefetch outside a memo does nothing");
  await store.setJSON("lockless", 1);
  assert.equal(await used(() => store.withMemo(async () => {
    assert.ok(await store.takeLock("L", 10));
    assert.equal(await store.takeLock("L", 10), null, "locks never go through the memo");
  })), 2);

  /* ---------------- story cards: one MGET; the big-story check reads none for ordinary stories */
  const { loadCards, saveCards } = await import("../../src/lib/stories/store");
  const ids = Array.from({ length: 100 }, (_, i) => `s${i}`);
  await saveCards([{ id: "s7", scope: "world", explainedAt: new Date().toISOString() } as never]);
  let cards: Record<string, unknown> = {};
  assert.equal(await used(async () => void (cards = await loadCards("world", ids))), 1, "100 cards: one MGET (was 100 GETs)");
  assert.deepEqual(Object.keys(cards), ["s7"]);
  const { markBigStory } = await import("../../src/lib/stories/big");
  const now = new Date();
  const ordinary = ids.map((id) => ({ id, kind: "important", firstSeen: new Date(now.getTime() - 5 * 3600_000).toISOString(), members: [{ id: `${id}-m`, source: "A", publishedAt: now.toISOString() }], outlets: ["A"] }));
  const before = snap();
  assert.equal(await markBigStory("world", ordinary as never, now), false);
  const big = since(before);
  assert.ok(![...big.counts.keys()].some((k) => k.includes("story:world") || k.startsWith("MGET")), `no card reads when no story qualifies: ${top(big.counts)}`);
  assert.ok(big.total <= 2, `big-story check with 100 ordinary stories: ${big.total} commands`);

  /* ---------------- concept cards and card translations: one MGET each (V_31; were one or two GETs apiece) */
  const { loadConcepts, writeConcepts, conceptKey, conceptTrKey } = await import("../../src/lib/stories/concepts");
  const terms = ["bond yield", "tariff", "margin debt"];
  for (const [i, s] of ["bond-yield", "tariff", "margin-debt"].entries()) {
    await store.setJSON(conceptKey(s), { slug: s, term: terms[i], plain: "p", lang: "en", writtenAt: "" });
    await store.setJSON(conceptTrKey(s, "vi"), { slug: s, term: `vi ${terms[i]}`, plain: "p", lang: "vi", writtenAt: "" });
  }
  let got: { term: string }[] = [];
  assert.equal(await used(async () => void (got = await loadConcepts(["bond-yield", "tariff", "margin-debt", "unknown"], "vi"))), 1, "three translated concepts: one MGET");
  assert.deepEqual(got.map((c) => c.term), terms.map((t) => `vi ${t}`), "in order, unknown ones left out");
  assert.equal(await used(() => writeConcepts(terms, "en", "shared", new Date())), 3, "seen for the first time by the list of all words (V_34): one MGET, today's count, the list");
  assert.ok((await used(() => writeConcepts(terms, "en", "shared", new Date()))) <= 2, "nothing to write: one MGET and today's count");
  assert.ok((await used(() => writeConcepts(["margin debt"], "en", "shared", new Date(), false))) <= 2);
  /* the glossary pages (V_34): two commands for the whole list, then none for an hour, whatever page is opened */
  const { aiConcepts, resetLearnPages } = await import("../../src/lib/terms/page");
  resetLearnPages();
  let words: { slug: string }[] = [];
  assert.equal(await used(async () => void (words = (await aiConcepts("vi")).list)), 2, "the list: one GET, one MGET");
  assert.deepEqual(words, [], "bond yield, tariff and margin debt are built in: the AI's texts give way");
  assert.equal(await used(async () => { for (let i = 0; i < 50; i++) await aiConcepts("vi"); }), 0);
  const { cachedCards, cardTrKey } = await import("../../src/lib/translate");
  const trCards = ["a", "b", "c", "d"].map((id) => ({ id, scope: "world", lang: "en", explainedAt: "t", title: `T${id}`, what: "", why: "", world: "", markets: [], past: null, concepts: [], memberIds: [], outlets: [] }) as never);
  await store.setJSON(cardTrKey(trCards[1], "vi"), ["Vi b"]);
  let shown: { title: string }[] = [];
  assert.equal(await used(async () => void (shown = await cachedCards(trCards, "vi"))), 1, "four cards' translations: one MGET");
  assert.deepEqual(shown.map((c) => c.title), ["Ta", "Vi b", "Tc", "Td"]);

  /* ---------------- reader routes */
  const route = async (p: string) => {
    const m = (await import(`../../src/app/api/${p.split("?")[0]}/route`)) as { GET: (r: Request) => Promise<Response> };
    return used(async () => void (await (await m.GET(new Request(`http://sim.test/api/${p}`))).text()));
  };
  const atMost = async (p: string, max: number, why: string) => {
    await store.flushMeter(); // so a meter flush (1-2 commands) doesn't land inside the count
    const n = await route(p);
    assert.ok(n <= max, `${p}: ${n} commands, at most ${max}: ${why}`);
  };
  await atMost("predictions?section=world", 1, "one MGET (was 6 GETs)");
  await atMost("predictions?section=world&lang=vi", 2, "with a translation: two MGETs");
  await atMost("digest?section=world&lang=en", 1, "a shared briefing with a language: one MGET, no settings read");
  await atMost("news?section=world", 1, "one GET");
  await atMost("status?schedule=1", 6, "a handful (was ~45)");
  const S = await import("../../src/lib/scheduler");
  assert.equal(await used(() => S.scheduleReport()), 1, "the schedule report: one MGET (was a GET per slot)");

  /* ---------------- an idle tick */
  db.clear();
  const t = Date.now();
  for (const o of TT.occurrences(t - 3 * 86400_000, t + 3600_000)) await store.setJSON(TT.runKey(o), { items: {}, sets: {}, done: "seed" });
  const fresh = { at: new Date(t).toISOString(), items: [], errors: [] };
  for (const s of ["world", "us", "vn"]) await store.setJSON(`news:${s}`, fresh);
  await store.setJSON("sched:graded", { at: new Date(t).toISOString() }); // graded this hour
  await store.setJSON("sched:digest", { at: new Date(t).toISOString() }); // today's alert digest already sent (V_24: prefetched with the tick state)
  await store.setJSON("mail:subs", {}); // the 07:00 email list exists (V_29: built once on the first tick, then prefetched with the tick state)
  await store.flushMeter();
  const idle = snap();
  const r = await S.runTick({ sleep: async () => {} });
  const idleUse = since(idle);
  assert.ok(!r.unit && !r.headlines, `nothing due: ${JSON.stringify(r)}`);
  assert.ok(idleUse.total <= 4, `idle tick: lock, one MGET, release (+ meter): ${idleUse.total} [${top(idleUse.counts)}]`);

  /* ---------------- the meter */
  db.clear();
  await store.flushMeter();
  await store.setJSON("x", 1);
  await store.setJSON("y", 1);
  await store.flushMeter();
  const day = new Date().toISOString().slice(0, 10);
  assert.ok(Number(db.get(store.meterKey(day))?.v) >= 3, "the meter adds this instance's commands (and its own INCRBY) to today's total");
  const today = await store.redisToday();
  assert.ok(today && today.today >= 3 && today.target === 12_000 && today.projected >= today.today, `redisToday: ${JSON.stringify(today)}`);

  /* ---------------- a whole weekday */
  db.clear();
  counts.clear();
  clock.ms = Date.parse("2026-12-16T00:00:00Z");
  const t0 = Date.now();
  for (const o of TT.occurrences(t0 - 3 * 86400_000, t0 - 1)) await store.setJSON(TT.runKey(o), { items: {}, sets: {}, done: "seed" });
  const d = await simulateDay("2026-12-16T00:00:00Z");
  console.log(`  simulated day: ${d.total} commands (background ${d.background}, one reader tab ${d.reader}, all home markets ${d.home}), ${d.ticks} ticks, ${d.units} units`);
  console.log(`  by kind of key: ${top(d.byFamily)}\n  by address: ${top(d.readerByRoute)}`);
  assert.ok(d.units >= 30, `the day ran its units (${d.units})`);
  assert.ok(d.total <= 5_000, `a weekday stays far under 12K (4,517 since V_46; it was 5,440): ${d.total} [${top(d.byFamily)}]`);
  assert.ok(d.reader <= 1_000, `one tab open 12 h: ${d.reader} [${top(d.readerByRoute)}]`);
  assert.ok(d.home <= 400, `eleven home markets open for 24 h: ${d.home}`);
  const storyGets = [...d.byFamily].filter(([k]) => /^GET story:/.test(k)).reduce((a, [, n]) => a + n, 0);
  assert.ok(storyGets < 200, `story cards are read in batches, not one GET each: ${storyGets}`);

  console.log("REDIS BUDGET OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
