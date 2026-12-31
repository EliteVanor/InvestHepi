/**
 * V_55: Eastmoney does not answer. Its symbols are asked one after another, and each waited 1.5 s and asked again, so a
 * reader who opened a cold page waited for all of them (12 s and more; the page gives up after 6). Now the first silence is asked twice, a few more are
 * asked once, and then nobody asks for half a minute. The saved copy still stands in.
 */
import assert from "node:assert/strict";

let ms = Date.parse("2026-12-22T09:00:00Z");
Date.now = () => ms;
let mode: "ok" | "silent" | "busy" = "ok";
let asked = 0;
const bj = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
globalThis.fetch = (async () => {
  asked++;
  if (mode === "silent") throw new Error("timeout");
  if (mode === "busy") return new Response("", { status: 429 });
  return Response.json({ data: { preClose: 99, trends: [`${bj(ms - 60_000)},100`] } });
}) as typeof fetch;

(async () => {
  const E = await import("../../src/lib/eastmoney");
  const all = Object.keys(E.EM_SECID);
  const read = () => Promise.all(all.map((s) => E.emSession(s)));
  const t = (from: number) => performance.now() - from;

  assert.ok((await read()).every((x) => x?.last === 100));
  assert.equal(asked, all.length);

  /* it stops answering: few requests, one wait, and every symbol has its saved copy */
  mode = "silent";
  ms += 61_000;
  asked = 0;
  let from = performance.now();
  const saved = await read();
  assert.ok(saved.every((x) => x?.last === 100 && x.savedAt), "the last good copy stands in");
  assert.ok(asked <= 4, `${asked} requests for ${all.length} symbols`);
  assert.ok(t(from) < 2500, `one pause, not one for each symbol: ${Math.round(t(from))} ms`);

  /* a stock's line does not ask either while the source is silent */
  asked = 0;
  assert.equal(await E.emUsSeries("NVDA"), null);
  assert.equal(asked, 0);

  /* a minute later (the saved copies are read again) one request finds out, without the pause */
  ms += 61_000;
  from = performance.now();
  await read();
  assert.equal(asked, 1);
  assert.ok(t(from) < 500);

  /* it answers again: everything is asked and nothing is left out */
  mode = "ok";
  ms += 61_000;
  asked = 0;
  assert.ok((await read()).every((x) => x && !x.savedAt));
  assert.equal(asked, all.length);

  /* one bad moment is still tried again (the service is flaky from abroad) */
  E.clearEmCache();
  let first = true;
  const good = globalThis.fetch;
  globalThis.fetch = (async (...a: Parameters<typeof fetch>) => (first ? ((first = false), new Response("", { status: 502 })) : good(...a))) as typeof fetch;
  assert.equal((await E.emSession("^FTSE"))?.last, 100);
  globalThis.fetch = good;

  /* a "too many requests" is an answer: that symbol is not asked twice, and the others are still asked */
  mode = "busy";
  ms += 61_000;
  asked = 0;
  await read();
  assert.equal(asked, all.length);
  console.log("SILENT SOURCE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
