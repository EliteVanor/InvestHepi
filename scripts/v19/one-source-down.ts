/**
 * V_56: one source at a time stops working, in three ways: it refuses, it answers with something that is not data, or nobody answers. The app catches
 * that in more than a hundred places, and no test went through most of them. Whatever fails, every section still has a briefing with its headlines, every
 * page that reads numbers answers with what the others gave, and no text shows a missing number.
 */
import assert from "node:assert/strict";
import { clock, fakeFetch, installClock, simEnv } from "../redis-sim";

installClock("2026-12-16T00:20:00Z"); // Wednesday, before Tokyo's and Hanoi's opens
simEnv();

const SOURCES: Record<string, RegExp> = {
  Yahoo: /finance\.yahoo\.com/,
  Nasdaq: /nasdaq\.com/,
  VNDirect: /vndirect\.com\.vn/,
  DNSE: /entrade\.com\.vn/,
  Vietcap: /vietcap\.com\.vn/,
  Eastmoney: /eastmoney\.com/,
  "Google News": /news\.google\.com/,
  "every other feed": /(cafef|vnexpress|cnbc|bbci|npr|aljazeera|tuoitre|vietstock)\./,
  Groq: /api\.groq\.com/,
  Gemini: /generativelanguage/,
  "statistics and the Treasury": /bls\.gov|treasury\.gov|sec\.gov/,
};
const WAYS: Record<string, () => Promise<Response>> = {
  refuses: async () => new Response("no", { status: 503 }),
  nonsense: async () => new Response("<!doctype html><title>Sorry</title>", { status: 200, headers: { "content-type": "text/html" } }),
  silent: async () => {
    throw new TypeError("fetch failed");
  },
};
let down: [RegExp, () => Promise<Response>] | null = null;
let hit = 0;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  if (down?.[0].test(String(u instanceof Request ? u.url : u))) return hit++, down[1]();
  return nasdaqHistory(String(u)) ?? fakeFetch(u, init);
}) as typeof fetch;
/** The second source of a US company's line, which the simulated day does not have. */
function nasdaqHistory(url: string): Response | null {
  if (!url.includes("api.nasdaq.com/api/quote/") || !url.includes("/historical")) return null;
  const days = Array.from({ length: 30 }, (_, i) => new Date(clock.ms - (i + 1) * 86_400_000)).filter((d) => d.getUTCDay() % 6);
  const rows = days.map((d, i) => ({ date: [d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCFullYear()].join("/"), close: String(110 - i * 0.1) }));
  return Response.json({ data: { tradesTable: { rows } } });
}
const stray: unknown[] = [];
process.on("unhandledRejection", (e) => stray.push(e));
for (const k of ["warn", "error"] as const) console[k] = () => {};

/** What a reader would see of a value that is missing. */
const HOLE = /\bNaN\b|\bundefined\b|\[object Object\]|\bInfinity\b|Invalid Date/;
const ROUTES = ["digest?section=world&lang=en", "digest?section=vn&lang=vi", "news?section=us", "predictions?section=vn", "quotes?symbols=^GSPC,^VNINDEX.VN,GC=F,AAPL,EURUSD=X", "chart?symbol=^VNINDEX.VN&range=1mo", "chart?symbol=AAPL&range=5d", "home?market=vn", "home?market=jp", "today", "stock?symbol=FPT.VN&lang=vi", "stock?symbol=NVDA&lang=en", "calendar?section=us", "status"];

(async () => {
  const { refreshShared } = await import("../../src/lib/pipeline");
  const { runPrediction } = await import("../../src/lib/predictions");
  const { clearPriceCaches } = await import("../../src/lib/chart");
  const { resetYahoo } = await import("../../src/lib/yahoo");
  const { clearEmCache } = await import("../../src/lib/eastmoney");
  const { runTick } = await import("../../src/lib/scheduler");
  const read = async (p: string) => {
    const { GET } = (await import(`../../src/app/api/${p.split("?")[0]}/route`)) as { GET: (r: Request) => Promise<Response> };
    const r = await GET(new Request(`http://sim.test/api/${p}`));
    return { status: r.status, text: await r.text() };
  };
  const { isTradingDay } = await import("../../src/lib/markets");
  const t0 = clock.ms;
  /** The next Wednesday morning on which Hanoi trades: nothing is held from the time before. */
  let week = 0;
  const nextWednesday = () => {
    do clock.ms = t0 + week++ * 7 * 86_400_000;
    while (!isTradingDay(new Date(clock.ms).toISOString().slice(0, 10), "Asia/Ho_Chi_Minh"));
  };
  let n = 0;
  for (const [name, re] of [["", /^$/] as const, ...Object.entries(SOURCES)])
    for (const [way, answer] of Object.entries(name ? WAYS : { "all well": WAYS.refuses })) {
      const say = `${name || "nothing"} ${way}`;
      nextWednesday(), n++;
      clearPriceCaches(), resetYahoo(), clearEmCache();
      down = [re, answer];
      hit = 0;
      for (const s of ["world", "us", "vn"] as const) {
        const d = await refreshShared(s, "en", new Date());
        assert.ok(d.news.length > 0, `${say}: ${s} has headlines`);
        assert.ok(d.quotes.length > 0, `${say}: ${s} has prices`);
        assert.ok(d.analysis.headline && !HOLE.test(JSON.stringify(d.analysis) + JSON.stringify(d.stories ?? [])), `${say}: ${s} reads well`);
      }
      const p = await runPrediction({ market: "vn", phase: "pre", now: new Date() });
      assert.ok(p.ok || /^unavailable: /.test(p.note) || /Groq|Gemini/.test(name), `${say}: Vietnam's prediction: ${p.note}`);
      await runTick({ sleep: async (ms) => void (clock.ms += ms) });
      for (const route of ROUTES) {
        const r = await read(route);
        assert.ok(r.status === 200, `${say}: /api/${route} answers ${r.status} ${r.text.slice(0, 120)}`);
        assert.ok(!HOLE.test(r.text), `${say}: /api/${route} shows ${r.text.match(new RegExp(`.{40}(${HOLE.source}).{20}`))?.[0]}`);
      }
      if (process.env.SHOW) console.log(say, hit, p.note);
    }
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(stray, [], "nothing fails without being caught");
  console.log(`ONE SOURCE DOWN OK (${n} mornings)`);
})().catch((e) => (console.log(e), process.exit(1)));
