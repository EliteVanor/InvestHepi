/** V_60: one number on every screen. Currencies (Yahoo's daily rows hold each day's first price), prices that come late, a coin's month, and weekdays from nowhere. */
import assert from "node:assert/strict";
import { promises as fs } from "fs";
import path from "path";
import { pinClock } from "../clock";

pinClock("2026-12-29T16:28:00Z");

const DAY = 86_400;
const at = (iso: string) => Date.parse(iso) / 1000;
/** Yahoo's replies of Dec 29 2026, 16:28 UTC. The day before really ended at 162.673 yen, and VNDirect's close was 162.73. */
const YEN: [string, number][] = [["2026-12-16", 161.793], ["2026-12-17", 162.144], ["2026-12-18", 161.496], ["2026-12-21", 161.691], ["2026-12-22", 161.692], ["2026-12-23", 161.609], ["2026-12-24", 161.809], ["2026-12-28", 161.907], ["2026-12-29", 162.675]];
const YUAN: [string, number][] = [["2026-12-16", 6.7004], ["2026-12-17", 6.711], ["2026-12-18", 6.7052], ["2026-12-28", 6.7052], ["2026-12-29", 6.6599]];
const coin: [string, number][] = Array.from({ length: 60 }, (_, i) => [new Date((at("2026-12-29T00:00:00Z") - (59 - i) * DAY) * 1000).toISOString().slice(0, 10), 40_000 + i * 100]);
const rows = (l: [string, number][]) => ({ timestamp: l.map(([d]) => at(`${d}T00:00:00Z`)), close: l.map(([, c]) => c) });
const full = (price: number, change: number) => ({ fulldayPrice: price, fulldayChange: change });
const DAILY: Record<string, object> = {
  "JPY=X": { ...rows(YEN), chartPreviousClose: 157.361, ...full(162.675, 0.002) },
  "CNY=X": { ...rows(YUAN), chartPreviousClose: 6.7103, ...full(6.6599, -0.0114) },
  "BTC-USD": { ...rows(coin), ...full(45_900, 100) },
};
const minutes = (price: number) => ({ timestamp: [at("2026-12-29T00:00:00Z"), at("2026-12-29T16:27:00Z")], close: [price, price] });
const TODAY: Record<string, object> = {
  // A shade off, as the euro's was (1.0675 and 1.0674): both screens take the same field.
  "JPY=X": { ...minutes(162.675), chartPreviousClose: 162.7, ...full(162.675, 0.002) },
  "CNY=X": { ...minutes(6.6599), chartPreviousClose: 6.6713, ...full(6.6599, -0.0114) },
  "BTC-USD": { timestamp: [at("2026-12-29T00:00:00Z"), at("2026-12-29T02:00:00Z")], close: [45_800, 45_900], chartPreviousClose: 45_800, ...full(45_900, 100) },
};
const vnd = [["2026-12-18", 6.7075], ["2026-12-21", 6.7066], ["2026-12-22", 6.7072], ["2026-12-23", 6.7048], ["2026-12-24", 6.6791], ["2026-12-25", 6.6809], ["2026-12-28", 6.6821]].map(([d, c]) => ({ code: "USD_CNY", tradingDate: d, openPrice: c, highPrice: c, lowPrice: c, closePrice: c, volume: 0 }));
let asked = 0;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const u = new URL(String(input));
  if (u.pathname.endsWith("/spark")) {
    const from = u.searchParams.get("range") === "1d" ? TODAY : DAILY;
    return Response.json(Object.fromEntries(u.searchParams.get("symbols")!.split(",").filter((s) => from[s]).map((s) => [s, from[s]])));
  }
  if (u.pathname.endsWith("/currencies")) return asked++, Response.json({ data: vnd });
  return new Response("", { status: 404 });
}) as typeof fetch;

(async () => {
  const { currencyDays, parseSpark } = await import("../../src/lib/yahoo");
  const { getQuotes } = await import("../../src/lib/market");
  const { currentQuotes } = await import("../../src/lib/quote");
  const { parseYahooChart } = await import("../../src/lib/chart");
  const { isStale } = await import("../../src/lib/quote-view");
  const { fmtChange, fmtPct, moveTone } = await import("../../src/lib/format");
  const { strayWeekdays, weekdaysIn } = await import("../../src/lib/stories/weekday");

  // --- a currency's daily rows ---
  const iso = (l: [number, number][]) => l.map(([t, c]) => [new Date(t * 1000).toISOString().slice(0, 10), c]);
  const raw = (l: [string, number][], hour = "00:00"): [number, number][] => l.map(([d, c]) => [at(`${d}T${hour}:00Z`), c]);
  const yen = iso(currencyDays(raw(YEN), 162.675, 162.673));
  assert.deepEqual(yen.slice(-4), [["2026-12-23", 161.809], ["2026-12-24", 161.907], ["2026-12-28", 162.673], ["2026-12-29", 162.675]], "a day ends where the next one starts, and yesterday where today's change is measured from");
  assert.deepEqual(iso(currencyDays(raw(YUAN), 6.6599, 6.6713)), [["2026-12-28", 6.6713], ["2026-12-29", 6.6599]], "nothing from before the hole");
  assert.deepEqual(iso(currencyDays(raw(YEN.slice(0, 7).concat([["2026-12-28", 162.2]])), 162.2, 161.8)).slice(-3), [["2026-12-23", 161.809], ["2026-12-25", 161.8], ["2026-12-28", 162.2]], "a missing yesterday is filled, and the day before it is not given today's price");
  // Every row there, but standing still (the chart's reply): the same hole.
  const still: [string, number][] = [["2026-12-16", 6.7004], ["2026-12-17", 6.711], ...["18", "21", "22", "23", "24", "28"].map((d): [string, number] => [`2026-12-${d}`, 6.7052]), ["2026-12-29", 6.6599]];
  assert.equal(currencyDays(raw(still), 6.6599, 6.6713).length, 2);
  // The Hong Kong dollar can end two days in a row on the same price.
  assert.equal(currencyDays(raw([["2026-12-22", 7.83], ["2026-12-23", 7.83], ["2026-12-24", 7.84], ["2026-12-28", 7.85], ["2026-12-29", 7.86]]), 7.86, 7.855).length, 5);
  // Summer: midnight in London is 23:00 UTC of the day before.
  assert.deepEqual(iso(currencyDays([at("2026-07-06T23:00:00Z"), at("2026-07-07T23:00:00Z"), at("2026-07-08T23:00:00Z")].map((t, i) => [t, 150 + i]), 152.5, 151.9)), [["2026-07-07", 151], ["2026-07-08", 151.9], ["2026-07-09", 152.5]]);
  assert.deepEqual(currencyDays(raw(YEN), 162.675, NaN), [], "no change field: another source is asked");
  // After its day a currency's last row is the first price too, far from the latest: still that day's change.
  assert.equal(parseSpark({ "JPY=X": { ...rows(YEN.slice(0, -1)), ...full(162.673, 0.873) } }, true).get("JPY=X")!.points.at(-2)![1], 161.8);
  assert.equal(parseSpark({ "GC=F": { ...rows([["2026-12-28", 3603.1], ["2026-12-29", 3575.6]]), ...full(3575.6, -27.5) } }, true).get("GC=F")!.points[0][1], 3603.1, "gold's rows hold real closes");

  // --- the briefing and the strip say the same ---
  const L = ["JPY=X", "CNY=X", "BTC-USD"];
  const brief = new Map((await getQuotes(L, { remember: false })).map((q) => [q.symbol, q]));
  const strip = new Map((await currentQuotes(L, { windows: true })).map((q) => [q.symbol, q]));
  for (const s of L.slice(0, 2)) {
    assert.equal(brief.get(s)!.source, "yahoo");
    assert.equal(brief.get(s)!.changePct.toFixed(3), strip.get(s)!.changePct.toFixed(3), `${s}: one change`);
  }
  assert.equal(brief.get("JPY=X")!.changePct.toFixed(2), "0.00", "a flat day, not +0.50%");
  assert.equal(brief.get("CNY=X")!.changePct.toFixed(2), "-0.17", "not -0.68% since a price of Dec 18");
  assert.deepEqual(brief.get("CNY=X")!.history.slice(-4), [["2026-12-24", 6.6791], ["2026-12-25", 6.6809], ["2026-12-28", 6.6713], ["2026-12-29", 6.6599]], "the days Yahoo missed come from VNDirect");
  assert.equal(strip.get("CNY=X")!.changes!["5d"]!.toFixed(2), ((6.6599 / 6.7072 - 1) * 100).toFixed(2));
  assert.equal(asked, 1, "one request for them");
  // 16:27 UTC is the 30th in Tokyo and 02:00 UTC the 28th in New York: the day is the daily row's.
  assert.deepEqual(L.map((s) => strip.get(s)!.session), L.map(() => "2026-12-29"));
  assert.ok(strip.get("BTC-USD")!.changes!["1mo"] != null, "a coin has a month's change");

  // --- the 6-month chart ---
  const chart = (l: [string, number][], price: number, change: number) => ({ chart: { result: [{ timestamp: rows(l).timestamp, indicators: { quote: [{ open: l.map(([, c]) => c), high: l.map(([, c]) => c + 0.1), low: l.map(([, c]) => c - 0.1), close: l.map(([, c]) => c) }] }, meta: { regularMarketPrice: price, chartPreviousClose: l[0][1], ...full(price, change) } }] } });
  const bars = parseYahooChart(chart(YEN, 162.675, 0.002), "JPY=X", "6mo").bars;
  assert.deepEqual(bars.slice(-2).map((b) => [b.o, b.c]), [[161.907, 162.673], [162.675, 162.675]]);
  assert.ok(bars.every((b) => b.h >= b.c && b.l <= b.c));
  assert.throws(() => parseYahooChart(chart(still, 6.6599, -0.0114), "CNY=X", "6mo"), /days missing/);
  assert.equal(parseYahooChart(chart(YEN, 162.675, 0.002), "JPY=X", "1mo").bars.at(-2)!.c, 161.907, "hourly bars are left alone");

  // --- a price that always comes 15 minutes late is not an old one ---
  const now = Date.parse("2026-12-29T16:15:00Z");
  const dax = (mins: number) => isStale({ symbol: "^GDAXI", intraday: true, session: "2026-12-29", asOf: now / 1000 - mins * 60 }, now);
  assert.deepEqual([15, 16, 20, 21].map(dax), [false, false, false, true]);

  // --- a move that rounds to nothing has no sign ---
  assert.deepEqual([-0.004, 0.004, 0, -0.006, 1.2].map((n) => fmtPct(n)), ["0.00%", "0.00%", "0.00%", "-0.01%", "+1.20%"]);
  // ... and no color: "0.00%" was green, as if it had risen (V_63). The digits shown decide, so the color and the number never disagree.
  assert.deepEqual([-0.004, 0.004, 0, -0.006, 1.2, NaN, undefined].map((n) => moveTone(n)), ["still", "still", "still", "down", "up", "still", "still"]);
  assert.deepEqual([0.04, -0.04, 0.06].map((n) => moveTone(n, 1)), ["still", "still", "up"]);
  const own = (await fs.readdir("src", { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && /\.tsx?$/.test(f.name)).map((f) => path.join(f.parentPath, f.name));
  assert.ok(own.length > 200, "the scan found the source");
  const zeroIsUp = (await Promise.all(own.map(async (f) => ((/>= 0 \? ["'`](up|ok)\b|< 0 \? ["'`](down|bad)["'`] : ["'`](up|ok)/.test(await fs.readFile(f, "utf8"))) ? f : "")))).filter((f) => f && !f.endsWith("small-chart.tsx")); // a bar of nothing has no height
  assert.deepEqual(zeroIsUp, [], "use moveTone: a move of nothing is not a rise");

  assert.deepEqual([fmtChange(-0.0031, "EURUSD=X", 1.0644), fmtChange(-0.004, "JPY=X", 162.67), fmtChange(61.84, "^GDAXI", 26516.42), fmtChange(-1250.4, "BTC-USD", 48000.5), fmtChange(600, "FPT.VN", 45400), fmtChange(0, "NVDA", 141)], ["-0.0031", "0.00", "+61.84", "-1,250", "+600", "0.00"]);

  // --- weekdays ---
  const tue = new Date("2026-12-29T14:12:00Z");
  const oil = [{ text: "Oil Prices Up - 28-12-26", at: "2026-12-29T04:56:00Z" }];
  assert.deepEqual(strayWeekdays("Global oil prices rose on Wednesday.", oil, tue), ["Wednesday"]);
  assert.deepEqual(strayWeekdays("Oil rose on Tuesday, after Monday's fall.", oil, tue), []);
  assert.deepEqual(strayWeekdays("Oil rose on Tuesday.", [{ text: "Oil up", at: "2026-12-27T10:00:00Z" }], tue), [], "today needs no report");
  assert.deepEqual(strayWeekdays("Giá dầu tăng hôm thứ Tư.", oil, tue), ["thứ Tư"]);
  assert.deepEqual(strayWeekdays("Đây là lần thứ hai và thứ năm trong năm.", oil, tue), [], "the second and the fifth time");
  for (const text of ["Fed to meet Wed.", "연준, 수요일 회의", "米連邦準備理事会、水曜日に会合", "美联储周三开会", "Họp vào thứ 4", "Réunion mercredi", "Sitzung am Mittwoch", "Reunión el miércoles"])
    assert.deepEqual(strayWeekdays("The Fed meets on Wednesday.", [{ text, at: "2026-12-27T10:00:00Z" }], tue), [], text);
  assert.deepEqual(strayWeekdays("It met on Monday.", [{ text: "Money moves this month" }], new Date("2026-12-31T12:00:00Z")), ["Monday"], "money and month name no day");
  assert.deepEqual(weekdaysIn("Chủ Nhật và Thứ Bảy").map((d) => d.day), [0, 6]);
  console.log("v19 same number everywhere: OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
