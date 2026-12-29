/**
 * V_59: a source that refuses this server is not asked again for every symbol, the same table is not read three times at once, and a Vietnamese
 * watchlist whose first two sources are away costs one request more, not seven per share. Counted, because no page shows it.
 */
import assert from "node:assert/strict";
import { clock, fakeFetch, installClock, simEnv } from "../redis-sim";

installClock("2026-12-29T03:30:00Z"); // Tuesday 10:30 in Hanoi, the morning session is on
simEnv();

type Answer = (url: string) => Response | Promise<Response>;
const no = (status: number): Answer => () => new Response("no", { status });
const silent: Answer = () => Promise.reject(new TypeError("fetch failed"));
let answers: [RegExp, Answer][] = [];
let asked: string[] = [];
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = decodeURIComponent(String(u instanceof Request ? u.url : u));
  asked.push(url);
  const a = answers.find(([re]) => re.test(url));
  if (a) return a[1](url);
  return ([YAHOO, NASDAQ, VND, DNSE, VIETCAP].some((re) => re.test(url)) || !/upstash/.test(url)) ? new Response("no", { status: 503 }) : fakeFetch(u, init);
}) as typeof fetch;
const count = (re: RegExp) => asked.filter((u) => re.test(u)).length;
const YAHOO = /finance\.yahoo\.com/, NASDAQ = /nasdaq\.com/, VND = /vndirect\.com\.vn/, DNSE = /entrade\.com\.vn/, VIETCAP = /vietcap\.com\.vn/;
const day = (back: number) => new Date(clock.ms - back * 86_400_000).toISOString().slice(0, 10);
/** VNDirect's tables: 20 days for each code, newest first, until yesterday. */
const tables: Answer = (url) => {
  const codes = url.match(/code:([^~]+)/)![1].split(",");
  return Response.json({
    data: codes.flatMap((code) =>
      Array.from({ length: 20 }, (_, i) =>
        /\/(stock_prices|vnmarket)/.test(url) ? { code, date: day(i + 1), open: 70, high: 71, low: 69, close: 70, nmVolume: 5, accumulatedVol: 5 } : { code, tradingDate: day(i + 1), openPrice: 70, highPrice: 71, lowPrice: 69, closePrice: 70 + i, volume: 1 },
      ),
    ),
  });
};
const SHARES = ["FPT", "VCB", "HPG", "VNM", "MWG", "TCB", "VIC", "VHM", "MSN", "GAS", "SSI"].map((c) => `${c}.VN`);

(async () => {
  const { worldDaily, clearWorldCache } = await import("../../src/lib/worldmarket");
  const { clearPriceCaches, getChart } = await import("../../src/lib/chart");
  const { resetYahoo, yahooCooling, yahooJson } = await import("../../src/lib/yahoo");
  const { currentQuotes, clearQuoteCaches } = await import("../../src/lib/quote");
  const { vndirectDaily } = await import("../../src/lib/vnmarket");
  const { nasdaqGet } = await import("../../src/lib/nasdaq");
  const { buildCalendar } = await import("../../src/lib/calendar");
  const { searchTickers } = await import("../../src/lib/search");
  const fresh = (a: [RegExp, Answer][]) => {
    clearPriceCaches(), resetYahoo(), clearWorldCache(), clearQuoteCaches();
    answers = a;
    asked = [];
  };

  /* the same table, asked for by three parts of a page at once */
  fresh([[VND, tables]]);
  const world = ["GC=F", "CL=F", "^GSPC", "EURUSD=X"];
  const three = await Promise.all([worldDaily(world), worldDaily(world), worldDaily(world)]);
  assert.equal(count(VND), 3, `one request per table: ${asked.join("\n")}`);
  for (const m of three) assert.deepEqual([...m.keys()].sort(), [...world].sort(), "everybody gets all of them");
  fresh([[VND, silent]]);
  await worldDaily(world);
  answers = [[VND, tables]];
  assert.equal((await worldDaily(world)).size, 4, "a failed request is not kept for the next one");

  /* Nasdaq says no */
  const US = ["AAPL", "MSFT", "NVDA", "AMZN", "META", "TSLA", "GOOGL", "JPM"];
  fresh([[NASDAQ, no(403)]]);
  for (const s of US) await getChart(s, "6mo").catch(() => null);
  assert.equal(count(NASDAQ), 1, "one refusal is enough");
  await searchTickers("apple");
  await buildCalendar([{ id: "t", label: "t", keywords: [], tickers: US } as never], new Date());
  assert.equal(count(NASDAQ), 1, "the search and the calendar know it too");
  clock.ms += 6 * 60_000;
  await buildCalendar([{ id: "t", label: "t", keywords: [], tickers: US } as never], new Date());
  assert.ok(count(NASDAQ) >= 2 && count(NASDAQ) <= 4, `after the pause it is asked again, three days at a time: ${count(NASDAQ)}`);
  fresh([[NASDAQ, () => Response.json({ data: null, status: { rCode: 400 } })]]);
  for (const s of US) await getChart(s, "6mo").catch(() => null);
  assert.equal(count(NASDAQ), 2 * US.length, "a symbol it does not know is an answer: the next one is asked, as a share and as a fund");
  assert.ok((await nasdaqGet("/api/x")).ok);

  /* Yahoo says no, or nothing */
  for (const [name, a, most] of [["403", no(403), 1], ["429", no(429), 1], ["silence", silent, 4], ["500", no(500), 4]] as const) {
    fresh([[YAHOO, a]]);
    for (const s of US) await yahooJson(`/v8/finance/chart/${s}`).catch(() => null);
    assert.equal(count(YAHOO), most, `Yahoo, ${name}`);
    assert.ok(yahooCooling());
    clock.ms += 91_000;
    assert.ok(!yahooCooling(), "for 90 seconds");
  }
  fresh([[YAHOO, no(404)]]);
  for (const s of US) await yahooJson(`/v8/finance/chart/${s}`).catch(() => null);
  assert.equal(count(YAHOO), US.length, "an unknown symbol is an answer");

  /* a Vietnamese watchlist */
  const live: Answer = (url) => {
    const t = Math.floor(clock.ms / 1000) - 120;
    return Response.json(Object.fromEntries(url.match(/symbols=([^&]+)/)![1].split(",").map((s) => [s, { symbol: s, timestamp: [t - 300, t], close: [70_500, 72_000], chartPreviousClose: 70_000 }])));
  };
  const watch = async (a: [RegExp, Answer][]) => {
    fresh(a);
    const q = await currentQuotes(SHARES, { now: new Date() });
    return { q, by: Object.fromEntries(Object.entries({ DNSE, VIETCAP, VND, YAHOO }).map(([k, re]) => [k, count(re)])) };
  };
  for (const [way, a] of [["silent", silent], ["refusing", no(403)], ["broken", no(502)]] as const) {
    const { q, by } = await watch([[DNSE, a], [VIETCAP, a], [VND, tables], [YAHOO, live]]);
    assert.equal(q.length, SHARES.length, `${way}: every share has a price`);
    assert.ok(q.every((x) => x.price === 72_000 && x.source === "yahoo"), `${way}, the session is on: Yahoo's live price: ${JSON.stringify(q[0])}`);
    assert.ok(by.DNSE <= 12 && by.VIETCAP <= 12, `${way}: they rest after three: ${JSON.stringify(by)}`);
    // One for all shares, and one for a month of closes behind the 5-day change.
    assert.ok(by.VND <= 2 && by.YAHOO <= 1, `${way}: one request each for the rest: ${JSON.stringify(by)}`);
  }
  const { q, by } = await watch([[DNSE, silent], [VIETCAP, silent], [VND, tables], [YAHOO, no(403)]]);
  assert.ok(q.length === SHARES.length && q.every((x) => x.price === 70_000 && x.source === "vndirect" && !x.intraday), "only the daily table: yesterday's close, not called live");
  assert.ok(Object.values(by).reduce((n, x) => n + x, 0) <= 28, JSON.stringify(by));

  /* a session that is over is not read again every minute; one that is on, or just ended, is */
  /** DNSE's minutes until now or the close of the day before; `short`: the line stops at noon. */
  const minutes = (short = false): Answer => (url) => {
    const at = (hm: string, back = 0) => Date.parse(`${day(back)}T${hm}:00Z`) / 1000;
    const open = clock.ms / 1000 >= at("02:00");
    const end = Math.min(at(short ? "04:30" : "07:45", open ? 0 : 1), Math.floor(clock.ms / 1000));
    const t = url.includes("resolution=1D") ? [at("07:45", 5), at("07:45", 4)] : [end - 120, end - 60, end];
    return Response.json({ t, o: t.map(() => 70), h: t.map(() => 70), l: t.map(() => 70), c: t.map(() => 70), v: t.map(() => 5) });
  };
  const again = async (at: string, a: Answer, later: number) => {
    clock.ms = Date.parse(at);
    fresh([[DNSE, a], [VND, tables]]);
    assert.equal((await currentQuotes(SHARES, { now: new Date() })).length, SHARES.length, at);
    asked = [];
    clock.ms += later * 60_000;
    await currentQuotes(SHARES, { now: new Date() });
    return count(DNSE);
  };
  assert.ok((await again("2026-12-29T03:30:00Z", minutes(), 1)) >= SHARES.length, "the session is on: asked again after a minute");
  assert.ok((await again("2026-12-29T08:00:00Z", minutes(), 1)) >= SHARES.length, "15 minutes after the close it may still be corrected");
  assert.equal(await again("2026-12-29T09:00:00Z", minutes(), 1), 0, "in the evening: the same numbers, no request");
  assert.equal(await again("2026-12-29T20:00:00Z", minutes(), 14), 0, "and at night");
  assert.ok((await again("2026-12-29T09:00:00Z", minutes(), 16)) >= SHARES.length, "every quarter of an hour it is checked");
  assert.ok((await again("2026-12-30T01:55:00Z", minutes(), 7)) >= SHARES.length, "the next session opens: asked at once");
  assert.ok((await again("2026-12-29T09:00:00Z", minutes(true), 1)) >= SHARES.length, "a line that stops before the close is not the last word");

  /* one share nobody knows does not send the others away */
  fresh([[DNSE, (url) => (url.includes("symbol=XYZ") ? new Response("no such symbol", { status: 404 }) : Response.json({ t: [day(2), day(1)].map((d) => Date.parse(`${d}T07:45:00Z`) / 1000), o: [70, 71], h: [70, 71], l: [70, 71], c: [70, 71], v: [5, 5] }))], [VND, (url) => (url.includes("XYZ") ? Response.json({ data: [] }) : tables(url))]]);
  for (let i = 0; i < 4; i++) await getChart("XYZ.VN", "6mo").catch(() => null), clearQuoteCaches(), (clock.ms += 31_000);
  assert.equal(count(DNSE), 4, "asked each time");
  assert.equal((await getChart("FPT.VN", "6mo")).source, "dnse", "DNSE is still asked");
  assert.equal((await vndirectDaily(SHARES, 10)).size, SHARES.length);
  console.log("FEW REQUESTS OK");
})().catch((e) => (console.log(e), process.exit(1)));
