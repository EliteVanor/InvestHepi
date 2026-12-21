/**
 * Dec 17 2026: Nasdaq's public API refused cloud servers from about Dec 15 (HTTP/2 reset, HTTP/1.1 hang),
 * so US stock and ETF charts fell back to old saved bars (a two-point "line" from Dec 10-11), sector tiles
 * went dashed and US / Europe / gold predictions were "unavailable". Pins the fix:
 *   - Finnhub is the current quote for US stocks and ETFs, Eastmoney the 1D/5D line, Nasdaq the fallback;
 *   - the freshness check: an answer that isn't current is set aside and the next source tried;
 *   - Nasdaq rests 5 minutes after it doesn't answer, then is tried again;
 *   - daily history that ends early gets Finnhub's latest closes; across a gap 5D/1M are left out;
 *   - an old saved series is flagged stale, never passed off as today's.
 */
import assert from "node:assert/strict";
import { promises as fs } from "fs";
import { pinClock } from "../clock";
import type { ChartData } from "../../src/lib/chart";

pinClock("2026-12-17T18:30:00Z"); // Thursday 13:30 New York, session open; last finished session Dec 16
process.env.VERCEL = "1";
process.env.FINNHUB_API_KEY = "test-key";
delete process.env.KV_REST_API_URL;
delete process.env.AUTH_SECRET;
delete process.env.APP_PASSWORD;

const T = (iso: string) => Date.parse(iso) / 1000;
const bj = (sec: number) => new Date(sec * 1000 + 8 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
/** Minute prices from 09:30 New York (14:30 UTC) on `date` to `untilIso`. */
const minutes = (date: string, untilIso: string, start: number) => {
  const out: string[] = [];
  for (let t = T(`${date}T14:30:00Z`), i = 0; t <= T(untilIso); t += 60, i++) out.push(`${bj(t)},${(start + i * 0.01).toFixed(3)}`);
  return out;
};

const state = {
  emUp: true,
  nasdaq: "down" as "down" | "old" | "current",
  finnhub: true,
  calls: { nasdaq: 0, finnhub: 0, em: 0 },
};
const usDate = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;

globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  if (url.includes("finance.yahoo.com")) return new Response("Too Many Requests", { status: 429 });
  if (url.includes("finnhub.io")) {
    state.calls.finnhub++;
    if (!state.finnhub) return new Response("{}", { status: 500 });
    const sym = new URL(url).searchParams.get("symbol")!;
    const c = sym === "SPY" ? 705 : 120;
    return new Response(JSON.stringify({ c, pc: c - 5, o: c - 3, h: c + 1, l: c - 4, t: T("2026-12-17T18:29:00Z") }), { status: 200 });
  }
  if (url.includes("eastmoney.com")) {
    state.calls.em++;
    if (!state.emUp) return new Response("bad gateway", { status: 502 });
    const secid = url.match(/secid=([^&]+)/)![1];
    // Only the right market answers (SPY on 107 Arca, AAPL on 105 Nasdaq), like the real service.
    const listed: Record<string, number> = { "107.SPY": 700, "105.AAPL": 300 };
    if (!(secid in listed)) return new Response(JSON.stringify({ data: null }), { status: 200 });
    const p = listed[secid];
    const nd = Number(url.match(/ndays=(\d)/)![1]);
    const trends = nd === 5 ? [...minutes("2026-12-16", "2026-12-16T21:00:00Z", p - 6), ...minutes("2026-12-17", "2026-12-17T18:28:00Z", p)] : minutes("2026-12-17", "2026-12-17T18:28:00Z", p);
    return new Response(JSON.stringify({ data: { preClose: p - 6, trends } }), { status: 200 });
  }
  if (url.includes("api.nasdaq.com")) {
    state.calls.nasdaq++;
    if (state.nasdaq === "down") throw new TypeError("fetch failed: other side closed");
    if (url.includes("/chart")) {
      // A 1-day line: yesterday's when "old", today's when "current" (wall clock written as UTC, as Nasdaq does).
      const day = state.nasdaq === "old" ? "2026-12-16" : "2026-12-17";
      const end = state.nasdaq === "old" ? 16 * 60 : 13 * 60 + 28;
      const chart = [];
      for (let m = 9 * 60 + 30; m <= end; m += 1) chart.push({ x: Date.parse(`${day}T00:00:00Z`) + m * 60_000, y: `$${(690 + m / 1000).toFixed(2)}` });
      return new Response(JSON.stringify({ data: { chart, previousClose: "$690.00" } }), { status: 200 });
    }
    return new Response(JSON.stringify({ data: null }), { status: 200 });
  }
  return new Response("", { status: 404 });
}) as typeof fetch;

(async () => {
await fs.rm(process.env.STORE_DIR || "/tmp/invest-helper", { recursive: true, force: true });

const { parseFinnhubQuote, clearFinnhub } = await import("../../src/lib/finnhub");
const { upToDate, mergeFinnhub, getChart, clearPriceCaches } = await import("../../src/lib/chart");
const { clearEmCache } = await import("../../src/lib/eastmoney");
const { currentQuotes, clearQuoteCaches } = await import("../../src/lib/quote");
const { getQuotes } = await import("../../src/lib/market");
const { setJSON } = await import("../../src/lib/store");

const reset = () => {
  clearFinnhub();
  clearPriceCaches();
  clearEmCache();
  clearQuoteCaches();
  state.calls = { nasdaq: 0, finnhub: 0, em: 0 };
};

/* ---------------- Finnhub's quote: session dates, unknown symbols */
{
  const q = parseFinnhubQuote({ c: 705, pc: 700, o: 702, h: 706, l: 699, t: T("2026-12-17T18:29:00Z") }, "SPY")!;
  assert.equal(q.session, "2026-12-17");
  assert.equal(q.prevSession, "2026-12-16");
  // Monday: the previous session is Friday; after Christmas the holiday is skipped.
  assert.equal(parseFinnhubQuote({ c: 1, pc: 1, t: T("2026-12-14T15:00:00Z") }, "SPY")!.prevSession, "2026-12-11");
  assert.equal(parseFinnhubQuote({ c: 1, pc: 1, t: T("2026-12-28T15:00:00Z") }, "SPY")!.prevSession, "2026-12-24");
  // An unknown symbol is answered with zeros, not an error.
  assert.equal(parseFinnhubQuote({ c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0, t: 0 }, "ZZZZ"), null);
}

/* ---------------- The freshness check */
const line = (asOfIso: string, extra: Partial<ChartData> = {}): ChartData => ({
  symbol: "SPY", range: "1d", bars: [{ t: T(asOfIso) - 60, o: 1, h: 1, l: 1, c: 1, v: 0 }, { t: T(asOfIso), o: 1, h: 1, l: 1, c: 1, v: 0 }],
  price: 1, prevClose: 1, changePct: 0, asOf: T(asOfIso), source: "nasdaq", ...extra,
});
const daily = (dates: string[], extra: Partial<ChartData> = {}): ChartData => ({
  symbol: "SPY", range: "1mo", bars: dates.map((d, i) => ({ t: T(`${d}T21:00:00Z`), o: 600 + i, h: 600 + i, l: 600 + i, c: 600 + i, v: 0 })),
  price: 600 + dates.length - 1, prevClose: 600, changePct: 0, asOf: T(`${dates.at(-1)}T21:00:00Z`), source: "nasdaq", ...extra,
});
{
  const now = new Date();
  assert.equal(upToDate(line("2026-12-17T18:25:00Z"), now), true, "a line updated 5 min ago is current");
  assert.equal(upToDate(line("2026-12-17T18:00:00Z"), now), false, "30 min without an update in session is not");
  assert.equal(upToDate(line("2026-12-16T21:00:00Z"), now), false, "yesterday's line during today's session is not");
  assert.equal(upToDate(line("2026-12-17T18:25:00Z", { stale: true }), now), false, "a source's own stale flag wins");
  // Before the open, yesterday's line is the latest session.
  assert.equal(upToDate(line("2026-12-16T21:00:00Z"), new Date("2026-12-17T13:00:00Z")), true);
  // Daily ranges may lag one session (rows are posted hours after the close), not two.
  assert.equal(upToDate(daily(["2026-12-14", "2026-12-15", "2026-12-16"]), now), true);
  assert.equal(upToDate(daily(["2026-12-11", "2026-12-14", "2026-12-15"]), now), true);
  assert.equal(upToDate(daily(["2026-12-10", "2026-12-11", "2026-12-14"]), now), false, "the Dec 14 history that production served");
}

/* ---------------- Daily history joined to Finnhub's latest closes */
{
  const now = new Date();
  const q = parseFinnhubQuote({ c: 705, pc: 700, o: 702, h: 706, l: 699, t: T("2026-12-17T18:29:00Z") }, "SPY")!;
  // Contiguous: Dec 16's close added, then today's current price (the session is open: its bar is the live point).
  const a = mergeFinnhub(daily(["2026-12-14", "2026-12-15"]), q, now);
  assert.deepEqual(a.bars.map((b) => new Date(b.t * 1000).toISOString().slice(0, 10)), ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"]);
  assert.equal(a.bars.at(-1)!.t, T("2026-12-17T18:29:00Z"));
  assert.equal(a.price, 705);
  assert.equal(a.prevClose, 700);
  assert.equal(a.freshFrom, undefined);
  assert.equal(a.closeVia, "finnhub");
  // A gap (Dec 12-15 missing): kept for the chart, but freshFrom marks the unbroken part.
  const b = mergeFinnhub(daily(["2026-12-10", "2026-12-11"], { stale: true }), q, now);
  assert.equal(b.freshFrom, "2026-12-16");
  assert.equal(b.stale, undefined, "joined to current closes, it isn't stale any more");
  // After the close, today's bar is its close.
  const c = mergeFinnhub(daily(["2026-12-15"]), { ...q, asOf: T("2026-12-17T21:00:00Z") }, new Date("2026-12-17T21:30:00Z"));
  assert.deepEqual(c.bars.map((x) => x.c), [600, 700, 705]);
}

/* ---------------- getChart: Eastmoney line first, Nasdaq rests, Finnhub last */
{
  reset();
  state.emUp = true;
  state.nasdaq = "down";
  const d = await getChart("SPY", "1d");
  assert.equal(d.source, "eastmoney", "SPY's 1-day line from Eastmoney");
  assert.equal(new Date(d.asOf * 1000).toISOString(), "2026-12-17T18:28:00.000Z");
  assert.equal(upToDate(d, new Date()), true);
  assert.equal(state.calls.nasdaq, 0, "Nasdaq not asked when the line is current");

  // Eastmoney down, Nasdaq refusing: Finnhub's quote, current (not the old saved line).
  reset();
  state.emUp = false;
  const f = await getChart("AAPL", "1d");
  assert.equal(f.source, "finnhub");
  assert.equal(f.price, 120);
  assert.equal(f.prevClose, 115);
  assert.equal(state.calls.nasdaq, 1, "one Nasdaq attempt (the first asset class fails, the rest are skipped)");
  // Nasdaq now rests: the next charts don't wait on it.
  state.calls.nasdaq = 0;
  await getChart("MSFT", "1d").catch(() => null);
  await getChart("NVDA", "6mo").catch(() => null);
  assert.equal(state.calls.nasdaq, 0, "after a failure Nasdaq rests 5 minutes on this instance");

  // Nasdaq answering an OLD line (yesterday's) while Eastmoney is down: the checker sets it aside for Finnhub's current quote.
  reset();
  state.emUp = false;
  state.nasdaq = "old";
  const o = await getChart("SPY", "1d");
  assert.equal(o.source, "finnhub", "yesterday's Nasdaq line is not current during today's session");
  // Nasdaq stays the fallback: current again, it is used when Eastmoney is down.
  reset();
  state.nasdaq = "current";
  state.finnhub = false;
  const n = await getChart("SPY", "1d");
  assert.equal(n.source, "nasdaq");
  // Nothing current anywhere: the newest answer is still shown (the quote marks it stale), never nothing.
  reset();
  state.nasdaq = "old";
  const old = await getChart("SPY", "1d");
  assert.equal(old.source, "nasdaq");
  assert.equal(upToDate(old, new Date()), false);
  state.finnhub = true;
  state.emUp = true;

  // 5D: Eastmoney's five sessions, previous close = the last price of the session before.
  reset();
  state.nasdaq = "down";
  const five = await getChart("SPY", "5d");
  assert.equal(five.source, "eastmoney");
  assert.ok(Math.abs(five.prevClose - (694 + 390 * 0.01)) < 1e-6, `5D previous close ${five.prevClose}`);
}

/* ---------------- The current quote and the sector tiles read Finnhub */
{
  reset();
  state.nasdaq = "down";
  const qs = await currentQuotes(["SPY", "XLY"]);
  const spy = qs.find((q) => q.symbol === "SPY")!;
  const xly = qs.find((q) => q.symbol === "XLY")!;
  assert.equal(spy.source, "finnhub");
  assert.equal(spy.session, "2026-12-17");
  assert.equal(spy.stale, false);
  assert.equal(spy.price, 705);
  assert.ok(Math.abs(spy.changePct - (5 / 700) * 100) < 1e-9);
  assert.equal(xly.source, "finnhub", "XLY showed 'Chart unavailable' and a dashed tile in production");
  assert.equal(xly.stale, false);
  assert.ok(state.calls.nasdaq === 0, "no Nasdaq call when Finnhub answers");
}

/* ---------------- Daily history: old saved series + Finnhub, and the stale flag */
{
  reset();
  state.nasdaq = "down";
  // What production had saved: SPY's daily bars ending Dec 11.
  await setJSON("chart:SPY", daily(["2026-12-09", "2026-12-10", "2026-12-11"], { range: "1y" }));
  const [q] = await getQuotes(["SPY"], { remember: false });
  assert.deepEqual(q.history, [["2026-12-16", 700], ["2026-12-17", 705]], "the latest finished close (predictions need it), then today's price; nothing across the Dec 14-15 gap");
  assert.equal(q.price, 705);
  assert.equal(q.prevClose, 700);
  assert.equal(q.stale, undefined);
  assert.equal(q.closeVia, "finnhub");
  // Finnhub down too: the saved series is served but flagged stale (it was passed off as current before).
  reset();
  state.finnhub = false;
  const [s] = await getQuotes(["SPY"], { remember: false });
  assert.equal(s.stale, true);
  state.finnhub = true;
}

console.log("US SOURCE FALLBACK OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
