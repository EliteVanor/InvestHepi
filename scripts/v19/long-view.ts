/**
 * V_40: the long view. The sums on series short enough to check by hand (long/math.ts), what the sources' files are read as
 * (long/read.ts), a slip in a price table, the address, and the words in 8 languages.
 */
import assert from "node:assert/strict";
import { fakeFetch, FAKE_URL, installClock, simEnv, since as sinceSnap, snap } from "../redis-sim";

installClock("2026-12-23T08:30:00Z");
simEnv();
process.env.AUTH_SECRET = "x";
process.env.AUTH_GOOGLE_ID = "x";
process.env.AUTH_GOOGLE_SECRET = "x";

const DAY = 86_400;
const T = (d: string) => Date.parse(`${d}T00:00:00Z`) / 1000;
let dead = false;
const asked: string[] = [];
const months = (from: number, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(from, i, 1)).toISOString().slice(0, 10));
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) return fakeFetch(input, init);
  asked.push(url);
  if (dead) return new Response("{}", { status: 503 });
  if (url.includes("/s-and-p-500/")) return new Response(["Date,SP500,Dividend,Earnings", "1925-12-01,12.46,0.6,1", ...months(1926, 40).map((d, i) => `${d},${100 + i},${i < 38 ? 12 : ""},`)].join("\n"));
  if (url.includes("/gold-prices/")) return new Response(["Date,Price", "1971-07,41", ...months(1971, 60).map((d, i) => `${d.slice(0, 7)},${43 + i}`)].join("\r\n"));
  if (url.includes("/exchange-rates/")) return new Response(["Date,Country,Exchange rate", ...months(2020, 30).flatMap((d) => [`${d},Euro,0.9`, `${d},Japan,150`, `${d},Venezuela,1`])].join("\n"));
  if (url.includes("symbol=VNINDEX")) return Response.json({ t: Array.from({ length: 30 }, (_, i) => T("2026-11-02") + i * DAY - 7 * 3600), o: [], h: [], l: [], c: Array.from({ length: 30 }, (_, i) => 1600 + i), v: [] });
  if (url.includes("code:USD_VND")) return Response.json({ data: Array.from({ length: 30 }, (_, i) => ({ code: "USD_VND", tradingDate: new Date((T("2026-09-01") + i * DAY) * 1000).toISOString().slice(0, 10), closePrice: i === 21 ? 6.7004 : 26000 + i })) });
  return new Response("{}", { status: 503 });
}) as typeof fetch;

(async () => {
  const M = await import("../../src/lib/long/math");
  const S = await import("../../src/lib/long/series");
  const V = await import("../../src/lib/long/view");
  const R = await import("../../src/lib/long/read");
  const { LONG_WORDS } = await import("../../src/lib/long/words");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const { withoutSlips } = await import("../../src/lib/worldmarket");
  const near = (a: number, b: number, what?: string) => assert.ok(Math.abs(a - b) < 1e-6, `${what ?? ""} ${a} is not ${b}`);
  type Row = import("../../src/lib/long/math").Row;

  // Falls: 110 to 88 is a fifth, over on the 5th; 120 to 90 is a quarter and not over.
  const wave: Row[] = [100, 110, 88, 99, 110, 120, 90].map((v, i) => [`2026-01-0${i + 1}`, v] as const);
  assert.deepEqual(M.falls(wave).map((f) => [f.peak, f.low, Math.round(f.pct), f.back]), [["2026-01-06", "2026-01-07", -25, null], ["2026-01-02", "2026-01-03", -20, "2026-01-05"]]);
  assert.deepEqual(M.falls(wave, { least: 21 }).length, 1, "smaller falls are left out");
  assert.deepEqual(M.falls(wave, { from: "2026-01-04" }).map((f) => f.peak), ["2026-01-06"], "a fall whose lowest day is before the stretch");
  assert.deepEqual(M.falls([["2026-01-01", 5], ["2026-01-02", 5]]), []);
  near(M.belowPeak(wave)!.pct, -25);

  // Growth: four times as much in exactly two years is double each year.
  near(M.growth([["2020-01-01", 10], ["2021-12-31", 40]])!.pct, 300);
  assert.ok(Math.abs(M.growth([["2020-01-01", 10], ["2021-12-31", 40]])!.yearly! - 100) < 0.2);
  assert.equal(M.growth([["2025-06-01", 10], ["2026-06-01", 12]])!.yearly, undefined, "no yearly rate for one year");

  // The same amount every month. Jan 1 is a holiday and Feb 1 a Sunday: both are paid on the next day with a price.
  const days: Row[] = [["2025-12-30", 9], ["2026-01-02", 10], ["2026-01-30", 12], ["2026-02-02", 20], ["2026-02-27", 10], ["2026-03-02", 25]];
  const p = M.plan(days, "2026-01", 100)!;
  // 10 + 5 + 4 = 19 pieces, 25 each.
  assert.deepEqual([p.n, p.paid, p.value, p.under, p.days], [3, 300, 475, 1, ["2026-01-02", "2026-02-02", "2026-03-02"]]);
  assert.deepEqual(p.worst, { date: "2026-02-27", paid: 200, value: 150 });
  assert.equal(M.plan(days, "2025-11", 100), null, "before the first value");
  assert.equal(M.plan(days, "2026-04", 100), null, "after the last one");
  assert.equal(M.plan(days, "2026-01", 0), null);
  // Savings: 1,461 days are four years; 10% a year makes 1,464.1 of 1,000.
  near(M.savings(["2020-01-01"], 1000, 10, "2024-01-01"), 1464.1);
  near(M.savings(["2020-01-01", "2024-01-01"], 1000, 0, "2024-01-01"), 2000);

  // Dates.
  assert.equal(M.shift("2024-02-29", -12), "2023-02-28");
  assert.equal(M.shift("2026-03-31", -1), "2026-02-28");
  assert.deepEqual(M.since(days, "2026-01-01").map(([d]) => d)[0], "2025-12-30", "a start on a holiday counts from the value before it");
  assert.equal(M.since(days, "2020-01-01").length, days.length);

  // Months and pairs.
  assert.deepEqual(M.monthly(days), [["2025-12-01", 9], ["2026-01-01", 11], ["2026-02-01", 15], ["2026-03-01", 25]]);
  const pair = M.together(days, [["2026-01-15", 50], ["2026-02-15", 100], ["2026-03-15", 75], ["2026-04-15", 1]])!;
  assert.deepEqual(pair[1], [["2026-01-01", 100], ["2026-02-01", 200], ["2026-03-01", 150]]);
  assert.deepEqual(pair[0].map(([d]) => d), pair[1].map(([d]) => d));
  near(pair[0][0][1], 100);
  assert.equal(M.together(days, [["2026-01-15", 50]]), null);
  assert.deepEqual(M.inMoney([["2026-01-01", 10], ["2026-02-01", 20]], [["2026-01-01", 0.5]]), [["2026-01-01", 5]], "a month without a rate is left out");
  assert.deepEqual(M.byYear([["2024-12-31", 100], ["2025-06-01", 90], ["2025-12-31", 150], ["2026-02-01", 75]]).map((y) => [y.year, y.pct]), [["2025", 50], ["2026", -50]]);
  // 12 a year is 1 a month: 1% more pieces at 100, then half a percent of 200.
  assert.deepEqual(V.withDividends([["a", 100], ["b", 100], ["c", 200]], [12, null, null]).map(([, v]) => Number(v.toFixed(4))), [100, 101, 203.01]);

  // Staying: 36 months that rise by 1 but for the last, which falls to 50. One year from every start: 24 starts, one of them lower.
  const steady: Row[] = Array.from({ length: 36 }, (_, i) => [new Date(Date.UTC(2020, i, 1)).toISOString().slice(0, 10), i === 35 ? 50 : 100 + i] as const);
  const one = M.stay(steady, 1)!;
  assert.deepEqual([one.n, one.lower, Math.round(one.best * 1e6) / 1e6], [24, 1, 12]);
  near(one.worst, (50 / 123 - 1) * 100);
  near(one.middle, ((12 / 111 + 12 / 112) / 2) * 100, "between the two in the middle: the starts at 111 and 112");
  assert.equal(M.stay(steady, 2), null, "12 starts are too few");
  // Today's prices: 100 when bread cost 1 is 300 now that it costs 3.
  assert.deepEqual(V.inPricesOfToday([["2020-01-01", 100], ["2020-02-01", 100], ["2020-03-01", 100]], { id: "sp500", at: "", ...S.pack([["2020-01-01", 1], ["2020-02-01", 1], ["2020-03-01", 1]]), cpi: [1, null, 3] }), [["2020-01-01", 300], ["2020-03-01", 100]]);

  // How common a day is: 10 falls of 2% and 230 rises of 0.1% in the year before.
  let v = 1000;
  const year: Row[] = [["2025-12-20", 1000]];
  for (let i = 1; i <= 240; i++) year.push([new Date((T("2025-12-24") + i * DAY) * 1000).toISOString().slice(0, 10), (v *= i % 24 === 0 ? 0.98 : 1.001)]);
  assert.deepEqual(M.likeToday(year, "2026-12-23", -2), { k: 10, n: 240 });
  assert.deepEqual(M.likeToday(year, "2026-12-23", -2.5), { k: 0, n: 240 });
  assert.deepEqual(M.likeToday(year, "2026-12-23", 0.1), { k: 230, n: 240 });
  assert.equal(M.likeToday(year, "2026-12-23", 0.01), null, "a day that hardly moved");
  assert.equal(M.likeToday(year.slice(100), "2026-12-23", -2), null, "too few days to call it a year");
  assert.equal(M.likeToday(year, year[150][0], -2), null, "only days before the session count");

  // The sentence, and the fall that offers the page.
  const { likeLine } = await import("../../src/lib/long/like-line");
  const { makeT } = await import("../../src/lib/i18n");
  const t = makeT("en");
  assert.equal(likeLine({ k: 11, n: 249 }, -1.2, t), "In the year before, it fell this much or more on 11 of 249 trading days.");
  assert.equal(likeLine({ k: 0, n: 249 }, 6, t), "On none of the 249 trading days in the year before did it rise this much.");
  const { bigFall, FALL_INDEXES } = await import("../../src/lib/long/big-fall");
  assert.deepEqual(FALL_INDEXES, S.LONG_IDS.filter((i) => /^(\^|\d)/.test(S.LONG[i].symbol)).map((i) => S.LONG[i].symbol).sort((a, b) => FALL_INDEXES.indexOf(a) - FALL_INDEXES.indexOf(b)), "every index of the long view, and no other");
  const q = (symbol: string, changePct: number, o = {}) => ({ symbol, changePct, session: "2026-12-23", ...o });
  const now = Date.parse("2026-12-23T08:30:00Z");
  assert.equal(bigFall([q("^GSPC", -2.1), q("^N225", -3), q("NVDA", -9), q("^VIX", -20)], now)?.symbol, "^N225");
  assert.equal(bigFall([q("^GSPC", -1.99), q("^HSI", 5), q("^FTSE", -4, { stale: true }), q("^GDAXI", -4, { session: "2026-12-10" })], now), null);

  // The drawing keeps the highest and the lowest day.
  const long: Row[] = Array.from({ length: 5000 }, (_, i) => [new Date(i * DAY * 1000).toISOString().slice(0, 10), i === 1234 ? 1 : i === 4321 ? 999 : 500 + (i % 7)] as const);
  const thin = M.thin(long);
  assert.ok(thin.length <= 402 && thin.some(([, x]) => x === 1) && thin.some(([, x]) => x === 999) && thin[0] === long[0] && thin.at(-1) === long.at(-1));

  // A slip in a table (the dollar at 6.70 dong) goes, a wild day stays.
  const bars = (l: number[]) => l.map((c, i) => ({ t: i, o: c, h: c, l: c, c, v: 0 }));
  assert.deepEqual(withoutSlips(bars([26021, 6.7, 26000])).map((b) => b.c), [26021, 26000]);
  assert.deepEqual(withoutSlips(bars([17, 37, 30, 25])).length, 4, "the fear index did double in a day");
  assert.deepEqual(withoutSlips(bars([17, 37])).length, 2);
  assert.deepEqual(withoutSlips(bars([26000, 26010, 6.7])).length, 2, "the newest one too");

  // Reading: each source's own shape, one read for everybody, no database command.
  const before = snap();
  const spx = (await R.longSeries("sp500"))!;
  assert.equal(S.unpack(spx)[0][0], "1926-01-01", "values before the index existed are left out");
  assert.equal(spx.div!.length, spx.d.length);
  assert.deepEqual(spx.div!.slice(-3), [12, null, null]);
  await Promise.all([R.longSeries("sp500"), R.longSeries("sp500")]);
  assert.equal(asked.filter((u) => u.includes("s-and-p")).length, 1);
  assert.equal(S.unpack((await R.longSeries("gold"))!)[0][0], "1971-08-01", "gold had a fixed price before");
  assert.equal(S.unpack((await R.longSeries("rate-EUR"))!)[0][1], 0.9);
  assert.equal(S.unpack((await R.longSeries("rate-JPY"))!)[0][1], 150);
  assert.equal(asked.filter((u) => u.includes("exchange-rates")).length, 1);
  const vn = S.unpack((await R.longSeries("vnindex"))!);
  assert.deepEqual([vn[0], vn.length], [["2026-11-02", 1600], 30], "a day in Hanoi is not the day before");
  const dong = S.unpack((await R.longSeries("dollar"))!);
  assert.ok(dong.length === 29 && dong.every(([, x]) => x > 20000));
  assert.equal(sinceSnap(before).total ?? 0, 0, "no database command");
  // A dead source is no answer, and the last good one stands in when there was one.
  dead = true;
  assert.equal(await R.longSeries("nikkei"), null);
  assert.ok(await R.longSeries("sp500", Date.now() + 13 * 3600_000));
  const { GET } = await import("../../src/app/api/long/route");
  const ask = (q: string) => GET(new Request(`http://x/api/long${q}`));
  assert.equal((await ask("?series=nikkei")).status, 503);
  for (const bad of ["", "?series=AAPL", "?series=rate-USD", "?series=rate-VND", "?series=__proto__"]) assert.equal((await ask(bad)).status, 400, bad);
  assert.match((await ask("?series=sp500")).headers.get("cache-control")!, /s-maxage=3600/);

  // Periods: only those the source is long enough for.
  const ten: Row[] = Array.from({ length: 121 }, (_, i) => [new Date(Date.UTC(2016, 11 + i, 1)).toISOString().slice(0, 10), 100 + i] as const);
  assert.deepEqual(V.periodsOf(ten), ["1", "5", "10", "all"]);
  assert.equal(V.longView(ten, "20")!.period, "all");
  assert.equal(V.longView(ten, "5")!.rows.length, 61);
  assert.equal(V.longView(ten.slice(0, 2), "5"), null);
  assert.equal(V.monthsBetween("2009-02-24", "2018-03-22"), 108);

  // The address says what is shown and never an amount of money.
  assert.equal(S.longPath({ lang: "de", i: "sp500", y: "10", start: "2016-12" }), "/long?i=sp500&y=10&from=2016-12&lang=de");
  assert.equal(S.longPath(), "/long");
  for (const x of ["2016-13", "2016-1", "1816-01", "x", null]) assert.ok(!S.isStart(x), String(x));

  // An address says what the page shows, both ways, and nonsense is the usual page.
  const wants = { i: "gold", beside: "vnindex", y: "20", money: "JPY", start: "2010-05" } as const;
  assert.deepEqual(S.longAsk(Object.fromEntries(new URL(`https://x.test${S.longPath({ ...wants, lang: "vi" })}`).searchParams), "vi"), wants);
  assert.deepEqual(S.longAsk({ i: "<b>", with: ["a"], y: "3", in: "BTC", from: "2010-13" }, "vi"), { i: "vnindex", beside: null, y: "10", money: "USD", start: null });
  assert.equal(S.longAsk({ i: "gold", with: "gold" }, "en").beside, null);

  // A date that ends in a full stop does not double the sentence's own, and nobody keeps a copy of that rule.
  const { fillIn } = await import("../../src/lib/one-stop");
  assert.equal(fillIn(LONG_WORDS.ko.begins, { d: "2000. 7. 28." }).includes(".."), false);
  assert.equal(fillIn("Seit {d}.", { d: "22. Dez." }), "Seit 22. Dez.");
  const { readdirSync, readFileSync } = await import("node:fs");
  const copies = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && readFileSync(`src/${f}`, "utf8").includes("replace(/\\.\\.("));
  assert.deepEqual(copies, ["lib/one-stop.ts"]);

  // Words: the same blanks in every language, every series named, nothing that tells a reader what to do.
  const flat = (o: object, at = ""): [string, string][] => Object.entries(o).flatMap(([k, x]) => (typeof x === "string" ? [[at + k, x] as [string, string]] : flat(x, `${at}${k}.`)));
  const blanks = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  const en = new Map(flat(LONG_WORDS.en));
  for (const { code } of LANGUAGES) {
    const own = flat(LONG_WORDS[code as "en"]);
    assert.equal(own.length, en.size, code);
    for (const [k, x] of own) {
      assert.equal(blanks(x), blanks(en.get(k)!), `${code} ${k}`);
      assert.ok(x.trim() && !x.includes("\u2014"), `${code} ${k}`);
    }
    for (const id of S.LONG_IDS) assert.ok(LONG_WORDS[code as "en"].name[id], `${code} ${id}`);
  }
  assert.doesNotMatch([...en.values()].join(" "), /\b(should|buy now|good time|recommend|stay invested)\b/i);

  console.log("LONG-VIEW OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
