/**
 * V_56: small sums that nothing checked. Seconds until a reader may ask again, the counters per address, the price bars of a Vietnamese source with
 * gaps in them, and the change over a chart's range.
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";
pinClock("2026-11-17T12:00:00Z");
for (const k of ["KV_REST_API_URL", "ANTHROPIC_API_KEY", "GROQ_API_KEY", "GEMINI_API_KEY", "ASK_DAILY_LIMIT"]) delete process.env[k];

let bars: Record<string, unknown> = {};
const asked: string[] = [];
globalThis.fetch = (async (u: string | URL | Request) => {
  const url = String(u instanceof Request ? u.url : u);
  asked.push(url);
  return url.includes("entrade.com.vn") ? Response.json(bars) : new Response("", { status: 404 });
}) as typeof fetch;

(async () => {
  /* ---- limits per address */
  const L = await import("../../src/lib/ratelimit");
  const from = (ip: string) => new Request("http://x/", { headers: { "x-real-ip": ip } });
  assert.equal(L.limits.ask(), 60, "60 questions a day unless the owner says otherwise");
  process.env.ASK_DAILY_LIMIT = "5";
  assert.equal(L.limits.ask(), 5);
  const at = (s: string) => new Date(`2026-11-17T12:00:${s}Z`);
  const mem = (ip: string, when: Date) => L.memHit("t", from(ip), 2, 60, when);
  assert.deepEqual([mem("1.1.1.1", at("10")), mem("1.1.1.1", at("20")), mem("1.1.1.1", at("59.500"))], [{ ok: true, retryAfterSec: 50 }, { ok: true, retryAfterSec: 40 }, { ok: false, retryAfterSec: 1 }], "two a minute; the wait ends with the minute");
  assert.equal(mem("2.2.2.2", at("30")).ok, true, "another address has its own count");
  assert.deepEqual(mem("1.1.1.1", new Date("2026-11-17T12:01:00Z")), { ok: true, retryAfterSec: 60 }, "a new minute, a new count");
  const day = (h: string, ip = "3.3.3.3") => L.ipHit("d", from(ip), 1, 86_400, new Date(`2026-11-17T${h}Z`));
  assert.deepEqual(await day("18:00:00"), { ok: true, used: 1, retryAfterSec: 6 * 3600 });
  assert.deepEqual(await day("23:59:00"), { ok: false, used: 2, retryAfterSec: 60 });
  // A flood of addresses does not push out this minute's counts.
  const next = new Date("2026-11-17T12:05:00Z");
  mem("4.4.4.4", next), mem("4.4.4.4", next);
  for (let i = 0; i < 5100; i++) mem(`10.0.${i >> 8}.${i & 255}`, next);
  assert.equal(mem("4.4.4.4", next).ok, false, "still over its limit after 5,100 others");

  /* ---- DNSE's bars: a gap in open, high or low takes the close; a bar without a price or a time is left out; stocks are in thousand dong */
  const V = await import("../../src/lib/vnmarket");
  const t = Date.parse("2026-11-16T02:00:00Z") / 1000;
  const raw = { t: [t + 60, t, t + 120, "x", t + 240], o: [null, 50, 1, 1, 0], h: [61, null, 1, 1, 0], l: [undefined, 49, 1, 1, 0], c: [60, 51, null, 70, 0], v: [5, null, 1, 1, 1] };
  assert.deepEqual(V.parseDnse(raw, false), [{ t, o: 50_000, h: 51_000, l: 49_000, c: 51_000, v: 0 }, { t: t + 60, o: 60_000, h: 61_000, l: 60_000, c: 60_000, v: 5 }]);
  assert.equal(V.parseDnse(raw, true)[0].c, 51, "an index is in points");
  assert.deepEqual(V.parseDnse(null, true), []);
  bars = { t: [t, t + 86_400], o: [1, 1], h: [1, 1], l: [1, 1], c: [1, 1], v: [1, 1] };
  asked.length = 0;
  await V.vnDaily("FPT.VN", 200);
  const span = new URL(asked[0]).searchParams;
  const days = (Number(span.get("to")) - Number(span.get("from"))) / 86_400;
  assert.ok(days > 300 && days < 320, `200 sessions need about 305 calendar days: ${days}`);

  /* ---- a year's change: from the first bar of the line to the price now; the 1-day chart has none */
  const Q = await import("../../src/lib/quote");
  const last = Date.parse("2026-11-17T02:15:00Z") / 1000; // Hanoi's Tuesday morning
  bars = { t: [last - 5 * 86_400, last - 4 * 86_400, last - 86_400, last], o: [80, 90, 99, 100], h: [80, 90, 99, 100], l: [80, 90, 99, 100], c: [80, 90, 99, 100], v: [1, 1, 1, 1] };
  const year = await Q.chartWithQuote("FPT.VN", "1y");
  assert.deepEqual([year.quote?.price, year.rangeChangePct], [100_000, 25], "80 to 100");
  assert.equal((await Q.chartWithQuote("FPT.VN", "1d")).rangeChangePct, null);
  console.log("SMALL SUMS OK");
})().catch((e) => (console.error(e), process.exit(1)));
