/** V_41: how we ask the sources: under an honest name, not again at once for what nobody knew, and not without end for one visitor. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { clearPriceCaches, getChart } from "../../src/lib/chart";
import { clearQuoteCaches } from "../../src/lib/quote";
import { noteStrange, strangeLimited } from "../../src/lib/ratelimit";
import { SYMBOL_LABELS } from "../../src/lib/symbols";
import { ALIASES } from "../../src/lib/tickers";
import { resetYahoo } from "../../src/lib/yahoo";
import { holdClock } from "../redis-sim";

const real = globalThis.fetch;
let asked: string[] = [];

(async () => {
  // One name for every source (feeds have their own, also honest: news.ts), no borrowed browser, no page's address.
  const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(`src/${f}`, "utf8")] as const);
  assert.deepEqual(files.filter(([, s]) => /AppleWebKit|Chrome\/\d/.test(s)).map(([f]) => f), []);
  assert.deepEqual(files.filter(([, s]) => /\b(Referer|Origin)["']?:/.test(s)).map(([f]) => f), []);
  assert.deepEqual(files.filter(([, s]) => /"User-Agent": (?!USER_AGENT|UA\b)/.test(s)).map(([f]) => f), []);

  globalThis.fetch = (async (u: RequestInfo | URL) => {
    asked.push(String(u));
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
  clearPriceCaches();
  clearQuoteCaches();
  resetYahoo();

  // A made-up symbol asks the sources once, then rests.
  for (const s of ["QQZZ", "QQZ.VN"]) {
    asked = [];
    await assert.rejects(getChart(s, "1d"));
    const first = asked.length;
    assert.ok(first > 0);
    await assert.rejects(getChart(s, "1d"));
    assert.equal(asked.length, first, `${s}: not asked again at once`);
  }
  const later = Date.now() + 31_000;
  const now = Date.now;
  Date.now = () => later;
  asked = [];
  await assert.rejects(getChart("QQZZ", "1d"));
  Date.now = now;
  assert.ok(asked.length > 0, "after half a minute it is asked again");

  // One address, many made-up symbols: the 201st waits. Asking for the same ones again costs nothing, and others are not held up.
  const from = (ip: string) => new Request("http://x.test/", { headers: { "x-real-ip": ip } });
  const t = 1_000_000;
  const codes = (n: number, a = 0) => Array.from({ length: n }, (_, i) => `S${a + i}`);
  for (let i = 0; i < 50; i++) noteStrange(from("9.9.9.1"), codes(60), t); // a source is down: the reader's page asks for its own symbols again and again
  assert.equal(strangeLimited(from("9.9.9.1"), t), null);
  for (let i = 0; i < 4; i++) noteStrange(from("9.9.9.2"), codes(60, i * 60), t);
  assert.equal(strangeLimited(from("9.9.9.2"), t)?.status, 429);
  assert.equal(strangeLimited(from("9.9.9.3"), t), null);
  noteStrange(from("9.9.9.6"), [...Object.keys(SYMBOL_LABELS), ...Object.keys(ALIASES), ...codes(150)], t);
  assert.equal(strangeLimited(from("9.9.9.6"), t), null, "our own symbols are no guesses, also when their source is down");
  assert.equal(strangeLimited(from("9.9.9.2"), t + 10 * 60_000), null, "the next window starts at zero");

  // The routes use both limits.
  const { GET: quotes } = await import("../../src/app/api/quotes/route");
  const { POST: search } = await import("../../src/app/api/search/route");
  const get = (path: string, ip: string) => new Request(`http://x.test${path}`, { headers: { "x-real-ip": ip } });
  const typed = (ip: string) => new Request("http://x.test/api/search", { method: "POST", headers: { "x-real-ip": ip }, body: JSON.stringify({ q: "", lang: "en" }) });
  const goOn = holdClock();
  let status = 0;
  for (let i = 0; i < 5; i++) status = (await quotes(get(`/api/quotes?symbols=${codes(60, i * 60).map((c) => `Q${c}`.slice(0, 12)).join(",")}`, "9.9.9.4"))).status;
  assert.equal(status, 429, "300 made-up symbols in one go");
  for (let i = 0; i < 95; i++) status = (await search(typed("9.9.9.5"))).status;
  assert.equal(status, 429, "search has the limit of the price routes");
  assert.equal((await quotes(get("/api/quotes?symbols=QQZZ", "9.9.9.5"))).status, 200, "and its own counter: typing does not use up the prices");
  goOn();
  globalThis.fetch = real;
  console.log("ASKING-SOURCES OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
