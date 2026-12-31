/**
 * V_63: a price source that takes the connection and then says nothing. Every request waits its whole time, and the callers ask one symbol or one
 * batch after another: a silent Yahoo held a cold World briefing for over 40 seconds, a silent Eastmoney for 34. A wait in which the source answered
 * nobody is enough now: nobody asks for half a minute. A source that is only slow for one symbol is still asked.
 */
import assert from "node:assert/strict";
import { clock, installClock, simEnv } from "../redis-sim";

installClock("2026-12-30T01:00:00Z");
simEnv();
process.env.FINNHUB_API_KEY = "test";

let asked = 0;
/** The addresses that hang, and what the others say. */
let hangs = /./;
let good = (): Response => Response.json({});
globalThis.fetch = (async (u: string | URL | Request) => {
  const url = String(u instanceof Request ? u.url : u);
  if (/upstash/.test(url)) return Response.json([]);
  asked++;
  if (!hangs.test(url)) return good();
  // What AbortSignal.timeout does, on the test's clock.
  await new Promise((r) => setTimeout(r, 1));
  clock.ms += 6000;
  throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
}) as typeof fetch;

(async () => {
  const { yahooJson, resetYahoo } = await import("../../src/lib/yahoo");
  const { emSession, EM_SECID, clearEmCache } = await import("../../src/lib/eastmoney");
  const { vnDaily, vndirectDaily, resetVnSources } = await import("../../src/lib/vnmarket");
  const { worldDaily, clearWorldCache } = await import("../../src/lib/worldmarket");
  const { nasdaqGet, resetNasdaq } = await import("../../src/lib/nasdaq");
  const { finnhubQuotes, finnhubProfile, clearFinnhub } = await import("../../src/lib/finnhub");
  const { PRICE_WAIT_MS } = await import("../../src/lib/source-rest");
  assert.ok(PRICE_WAIT_MS <= 6000, "a page gives up after a few seconds, so a source may not take longer");

  const US = Array.from({ length: 24 }, (_, i) => `A${String.fromCharCode(65 + i)}`);
  const VN = ["FPT.VN", "VCB.VN", "HPG.VN", "VNM.VN", "MWG.VN", "TCB.VN"];
  /** One after another, the way the callers go through a list. */
  const inTurn = async (list: string[], read: (s: string) => Promise<unknown>) => {
    for (const s of list) await read(s).catch(() => null);
  };
  const CASES: [string, number, () => Promise<unknown>, () => void][] = [
    ["Yahoo", 1, () => inTurn(US, (s) => yahooJson(`/v8/finance/chart/${s}`)), resetYahoo],
    ["Nasdaq", 1, () => inTurn(US, (s) => nasdaqGet(`/api/quote/${s}`)), resetNasdaq],
    ["Eastmoney", 1, () => Promise.all(Object.keys(EM_SECID).map((s) => emSession(s))), clearEmCache],
    ["the Vietnamese sources, one symbol at a time", 3, () => inTurn(VN, (s) => vnDaily(s, 30)), resetVnSources],
    ["VNDirect's tables", 1, () => inTurn(VN, (s) => vndirectDaily([s], 30)), resetVnSources],
    ["VNDirect's world tables", 1, () => inTurn(["GC=F", "EURUSD=X", "^GSPC"], (s) => worldDaily([s])), () => (resetVnSources(), clearWorldCache())],
    ["Finnhub's prices", 8, () => finnhubQuotes(US), clearFinnhub],
    ["Finnhub's names", 1, () => inTurn(US, (s) => finnhubProfile(s)), clearFinnhub],
  ];
  for (const [name, most, read, clear] of CASES) {
    clear();
    hangs = /./;
    asked = 0;
    await read();
    assert.ok(asked >= 1 && asked <= most, `${name}: ${asked} requests waited, not more than ${most}`);
    asked = 0;
    await read();
    assert.equal(asked, 0, `${name}: nobody asks right after`);
    clock.ms += 5 * 60_000 + 1000; // the longest rest (Nasdaq)
    asked = 0;
    await read();
    assert.ok(asked >= 1, `${name}: asked again later`);
    clear();
  }

  /* it answers the others while one symbol hangs: slow, not silent */
  hangs = /SLOW/;
  resetYahoo();
  const [slow] = await Promise.allSettled([yahooJson("/v8/finance/chart/SLOW"), yahooJson("/v8/finance/chart/AAPL")]);
  assert.equal(slow.status, "rejected");
  asked = 0;
  await yahooJson("/v8/finance/chart/MSFT");
  assert.equal(asked, 1, "one slow answer is no reason to leave a good source");

  /* Eastmoney says "busy" after three seconds: the next index is asked, not the same one again; a quick "busy" is tried once more */
  for (const [wait, times] of [[3000, 1], [200, 2]] as const) {
    clearEmCache();
    hangs = /^$/;
    good = () => ((clock.ms += wait), new Response("busy", { status: 503 }));
    asked = 0;
    await emSession("^FTSE");
    assert.equal(asked, times, `"busy" after ${wait} ms`);
  }

  /* a refusal rests longer than a silence, and a later silence does not shorten it */
  const { SourceRest } = await import("../../src/lib/source-rest");
  const r = new SourceRest(90_000);
  r.refused();
  r.waitedOut(clock.ms);
  clock.ms += 60_000;
  assert.ok(r.on, "still refused after a minute");
  clock.ms += 31_000;
  assert.ok(!r.on);
  console.log("HANGING SOURCE OK");
})().catch((e) => (console.log(e), process.exit(1)));
