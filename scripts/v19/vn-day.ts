/**
 * V_35: "Today in Vietnam" from recorded replies (Dec 22 2026, scripts/fixtures/vn-day): units, a day the source missed,
 * holidays, a dead source, half a day's numbers, and every sentence in every language.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { calTitle } from "../../src/components/calendar-labels";
import { renderSectionMail } from "../../src/lib/alerts";
import { clearDaysLike } from "../../src/lib/long/days-like";
import { dayView } from "../../src/lib/day-view";
import { planSymbols, stripPlan } from "../../src/components/shell/strip";
import { INDEX_ENDS, SECTION_STRIPS } from "../../src/lib/config";
import { coverage } from "../../src/lib/market-data";
import { isHoliday } from "../../src/lib/holidays";
import { makeT, type MsgKey } from "../../src/lib/i18n";
import { enMore } from "../../src/lib/i18n/en-more";
import { LANGUAGES, type LangCode } from "../../src/lib/languages";
import { isTradingDay } from "../../src/lib/markets";
import { isTermId } from "../../src/lib/terms/ids";
import { assemble, clearVnDay, freshMs, goldGap, parseFlow, parseGold, parseIndex, parseSectors, parseTop, vnDay } from "../../src/lib/vn-day";
import { dayLines, dayMissing, DAYS_SHOWN, SECTOR_INDEXES, type VnDay } from "../../src/lib/vn-day-lines";
import { FTSE_STEPS, HNX_MOVE, nextFtseStep, vnEvents } from "../../src/lib/vn-events";
import { clearWorldCache, parseWorld } from "../../src/lib/worldmarket";

const fixture = (f: string) => JSON.parse(readFileSync(path.join(__dirname, "../fixtures/vn-day", `${f}.json`), "utf8"));
const series = (f: string, code: string, table: "commodities" | "currencies") => parseWorld(fixture(f), table).get(code)!.map((b) => ({ date: new Date(b.t * 1000).toISOString().slice(0, 10), net: b.c }));
const NOW = new Date("2026-12-22T09:00:00Z"); // 16:00 in Hanoi
const parts = () => ({
  flow: parseFlow(fixture("flow")),
  index: parseIndex(fixture("index")),
  sectors: parseSectors(fixture("sectors")),
  gold: parseGold(fixture("gold")),
  spot: series("spot", "SPOT_GOLDS", "commodities"),
  rate: series("rate", "USD_VND", "currencies"),
  top: { date: "2026-12-22", bought: parseTop(fixture("bought"), "bought"), sold: parseTop(fixture("sold"), "sold") },
});
const HN = "Asia/Ho_Chi_Minh";

/* ---------------- the numbers */
{
  const p = parts();
  const d = assemble(p, NOW);
  assert.deepEqual(d.missing, []);
  assert.equal(Math.round(d.flow!.net / 1e9), 368, "full dong: 368 billion");
  assert.equal(d.flow!.streak, 1);
  assert.equal(d.flow!.days.length, DAYS_SHOWN);
  assert.equal(p.flow.find((x) => x.date === "2026-11-23")!.net, null, "a row of zeros is a day the source missed, not a day without trades");
  assert.equal(Math.round(p.flow.find((x) => x.date === "2026-11-25")!.net! / 1e9), -5179);
  assert.deepEqual([d.market!.up, d.market!.down, d.market!.flat], [138, 156, 64]);
  assert.ok(Math.abs(d.market!.avg20! / 13.75e12 - 1) < 0.01, "the average is of the 20 days before");
  assert.equal(d.sectors!.rows.length, SECTOR_INDEXES.length);
  assert.deepEqual([d.sectors!.rows[0].id, d.sectors!.rows.at(-1)!.id], ["VNIT", "VNENE"]);
  assert.deepEqual([d.gold!.buy, d.gold!.sell, d.gold!.change, d.gold!.since], [130.5e6, 134.5e6, -1e6, "2026-12-21"], "million dong per tael");
  // CafeF's own conversion of the same price is 113.8 million (it uses a bank's selling rate, 0.6% higher).
  assert.ok(d.gold!.world! / 113_829_005 > 0.99 && d.gold!.world! / 113_829_005 < 1, String(d.gold!.world));
  assert.equal(Math.round(d.gold!.gap! / 1e5), 214);
  assert.equal(d.gold!.days.at(-1)!.gap, d.gold!.gap, "the chart ends on the number in the sentence");
  assert.ok(d.gold!.days.every((x) => isTradingDay(x.date)), "no weekend gap from Friday's prices");
  assert.equal(d.dollar!.rate, 26123);
  assert.ok(d.dollar!.pct > 0.22 && d.dollar!.pct < 0.24);
  assert.deepEqual(d.top!.bought.map((x) => x.code).slice(0, 2), ["FPT", "VNM"]);
  assert.ok(d.top!.sold.every((x) => x.net < 0));
  const one = goldGap(100e6, 31.1034768, 1e6);
  assert.equal(Math.round(one.world), 37.5e6, "a tael is 37.5 grams");
}

/* ---------------- days in a row, holidays, a missing day */
{
  const flow = (l: [string, number | null][]) => assemble({ ...parts(), top: null, flow: l.map(([date, net]) => ({ date, net })) }, NOW).flow;
  assert.equal(flow([["2026-12-18", 1e11], ["2026-12-21", -1e11], ["2026-12-22", -2e11]])!.streak, 2, "over a weekend");
  assert.equal(flow([["2026-12-17", -1e11], ["2026-12-18", null], ["2026-12-21", -1e11], ["2026-12-22", -2e11]])!.streak, 2, "a missing day ends the count");
  const last = flow([["2026-12-18", -1e11], ["2026-12-21", -1e11], ["2026-12-22", null]])!;
  assert.deepEqual([last.date, last.streak], ["2026-12-21", 2], "today not posted yet: yesterday's number with its own date");
  assert.equal(flow([["2026-11-30", 1e11]]), undefined, "a number from weeks ago is not shown as the day's");
  // Tet: eleven days after the last session its numbers still stand, with their date.
  const tet = assemble({ ...parts(), index: parseIndex(fixture("index")).filter((x) => x.date <= "2026-12-11") }, NOW);
  assert.equal(tet.market!.date, "2026-12-11");
  // HOSE was closed on these days (no row in VNDirect's index series); two were missing from the table until V_35.
  const have = new Set(parseIndex(fixture("index")).map((x) => x.date));
  for (let t = Date.parse("2026-11-12"); t <= Date.parse("2026-12-22"); t += 86_400_000) {
    const day = new Date(t).toISOString().slice(0, 10);
    assert.equal(have.has(day), isTradingDay(day, HN), `${day}: the holiday table and the exchange's own series agree`);
  }
  assert.ok(isHoliday(HN, "2026-11-24") && isHoliday(HN, "2027-11-24") && isHoliday(HN, "2026-01-02"));
}

/* ---------------- sentences */
const text = (d: VnDay, lang: LangCode = "en") => Object.fromEntries(dayLines(d, makeT(lang), lang).map((l) => [l.id, [l.value, ...l.text, ...l.more].join(" ")]));
{
  const d = assemble(parts(), NOW);
  const en = text(d);
  assert.match(en.market, /^1,619\.59 \(\+0\.06%\) 138 stocks rose, 156 fell and 64 did not move\. The index rose, but more stocks fell than rose\. Shares worth 13\.8 trillion dong changed hands, about as much as on an average day\.$/);
  assert.match(en.gold, /^134\.5 million dong World gold costs about 113\.1 million dong, so SJC is 21\.4 million dong \(19%\) more expensive\. Shops buy it at 130\.5 million dong and sell it at 134\.5 million dong per tael \(37\.5 grams\)\. The selling price is 1 million dong lower than on Mon, Dec 21\./);
  assert.match(en.flow, /^\+368 billion dong Foreign investors bought 368 billion dong more than they sold\. Over the last 20 trading days they sold 11\.5 trillion dong more than they bought\./);
  assert.match(en.dollar, /^26,123 dong One US dollar costs 26,123 dong, 0\.2% more than the day before\. Over a month the dollar rose 1\.3% against the dong\.$/);
  assert.match(en.sectors, /Best: Tech \(\+1\.66%\), Shops and leisure \(\+1\.16%\)\. Weakest: Energy \(−2\.57%\), Industrials \(−0\.71%\)\./);
  assert.match(en.ftse, /after the close on Fri, Mar 19\. Vietnam then counts for 30% .* up from 10%/);
  assert.match(text(d, "vi").flow, /^\+368 tỷ đồng Khối ngoại mua nhiều hơn bán 368 tỷ đồng\. Trong 20 ngày giao dịch gần nhất, họ bán nhiều hơn mua 11\.530 tỷ đồng\./);
  assert.match(text(d, "fr").dollar, /26\s123 dongs/, "a plain number takes no « de »");

  const sold = assemble({ ...parts(), top: null, flow: parts().flow.filter((x) => x.date <= "2026-12-17") }, new Date("2026-12-17T10:00:00Z"));
  assert.match(text(sold).flow, /^−744 billion dong Foreign investors sold 744 billion dong more than they bought\. That is 2 trading days in a row of selling more\./);
  const even = { ...d, flow: { ...d.flow!, net: -5e9, streak: 4 }, top: undefined };
  assert.match(text(even).flow, /^−5 billion dong Foreign investors bought about as much as they sold\. Over/, "a tiny difference is no side, and no streak");

  // Half a day: the date says so, no comparison with whole days, no streak.
  const noon = assemble(parts(), new Date("2026-12-22T04:00:00Z"));
  const l = Object.fromEntries(dayLines(noon, makeT("en"), "en").map((x) => [x.id, x]));
  assert.equal(l.market.day, "Tue, Dec 22, so far today");
  assert.deepEqual(l.market.more, ["Shares worth 13.8 trillion dong changed hands."]);
  assert.equal(l.gold.day, "Tue, Dec 22");
  const evening = assemble(parts(), NOW);
  assert.equal(evening.market!.soFar, undefined);

  const flat: VnDay = { ...d, market: { ...d.market!, pct: 0, up: 100, down: 200 }, dollar: { ...d.dollar!, pct: 0.01, monthPct: 0 }, gold: { ...d.gold!, change: 0, gap: -2e6 } };
  const f = text(flat);
  assert.doesNotMatch(f.market, /but more stocks/);
  assert.equal(dayLines(flat, makeT("en"), "en")[0].tone, undefined, "no colour for no move");
  assert.match(f.dollar, /about the same as the day before\. Over a month it hardly moved\.$/);
  assert.match(f.gold, /2 million dong \(2%\) cheaper\..*The selling price is the same as on Mon, Dec 21\./);
  const down: VnDay = { ...d, market: { ...d.market!, pct: -0.5, up: 200, down: 100, avg20: 7e12 } };
  assert.match(text(down).market, /^1,619\.59 \(−0\.50%\) 200 stocks rose.*The index fell, but more stocks rose than fell\..*98% more than on an average day\.$/);
}

/* ---------------- a source that is out takes only its own line */
{
  const all = ["market", "gold", "flow", "dollar", "sectors", "ftse"];
  const cases: [keyof ReturnType<typeof parts>, string[], string[]][] = [
    ["flow", ["flow"], ["flow"]],
    ["index", ["market"], ["market"]],
    ["sectors", ["sectors"], ["sectors"]],
    ["gold", ["gold"], ["gold"]],
    ["rate", ["dollar"], ["dollar"]],
    ["spot", [], []],
    ["top", [], []],
  ];
  for (const [dead, gone, named] of cases) {
    const d = assemble({ ...parts(), [dead]: null }, NOW);
    assert.deepEqual(dayLines(d, makeT("en"), "en").map((l) => l.id), all.filter((x) => !gone.includes(x)), dead);
    assert.deepEqual(d.missing, named, dead);
  }
  const noRate = assemble({ ...parts(), rate: null }, NOW);
  assert.match(text(noRate).gold, /^134\.5 million dong Shops buy it at/, "no dollar rate: SJC's own prices, no gap");
  assert.equal(dayLines(noRate, makeT("en"), "en").find((l) => l.id === "gold")!.source, "CafeF");
  assert.equal(dayMissing(noRate, makeT("en"), "en"), "No number right now for: US dollar.");
  const none = assemble({ flow: null, index: null, sectors: null, gold: null, spot: null, rate: null, top: null }, NOW);
  assert.equal(none.missing.length, 5);
  for (const bad of [null, {}, { data: "x" }, { data: [{}] }, { Data: null }, "<html>"]) {
    assert.deepEqual(parseFlow(bad), []);
    assert.deepEqual(parseIndex(bad), []);
    assert.equal(parseSectors(bad), null);
    assert.deepEqual(parseTop(bad, "sold"), []);
    assert.deepEqual(parseGold(bad), { days: [], world: null });
  }
  const g = fixture("gold");
  g.Data.goldPriceWorldHistories[0].sellPrice = 134_500_000; // the same price in another unit
  assert.equal(parseGold(g).days.at(-1)!.date, "2026-12-21", "a changed unit is no price");
}

/* ---------------- every language: all sentences filled, every key used */
{
  const d = assemble(parts(), NOW);
  const used = new Set<string>();
  const variants: VnDay[] = [
    d,
    { ...d, flow: { ...d.flow!, net: -4e11, streak: 3, soFar: undefined }, market: { ...d.market!, pct: -1, up: 9, down: 3, avg20: 5e13 }, gold: { ...d.gold!, change: 2e6, gap: -3e6 }, dollar: { ...d.dollar!, pct: -1, monthPct: -2 } },
    { ...d, flow: { ...d.flow!, streak: 3, days: d.flow!.days.map((x) => ({ ...x, net: 1e11 })) }, market: { ...d.market!, soFar: true, avg20: 1e12 }, gold: { ...d.gold!, change: 0 }, dollar: { ...d.dollar!, pct: 0, monthPct: 0 } },
    { ...d, flow: { ...d.flow!, net: 0, days: [...d.flow!.days.slice(0, -1), { date: "2026-12-22", net: null }] }, market: { ...d.market!, avg20: 1e12 }, sectors: { ...d.sectors!, rows: SECTOR_INDEXES.map((id, i) => ({ id, pct: -i })).reverse() }, missing: ["gold", "flow"] },
    ...SECTOR_INDEXES.map((id) => ({ ...d, sectors: { ...d.sectors!, rows: [{ id, pct: 1 }, ...d.sectors!.rows.filter((r) => r.id !== id)] } })),
  ];
  for (const { code } of LANGUAGES) {
    const t = makeT(code);
    const spy = ((k: MsgKey, v?: Record<string, string>) => (used.add(k), t(k, v))) as ReturnType<typeof makeT>;
    for (const v of variants) {
      for (const l of dayLines(v, spy, code)) {
        const s = [l.label, l.value, ...l.text, ...l.more, l.day, l.chart?.title, ...(l.chart?.rows.map((r) => r.text) ?? [])].join(" ");
        assert.doesNotMatch(s, /\{|\}|vd\.|NaN|undefined|null|Infinity|\.\.|—|de de /, `${code} ${l.id}: ${s}`);
        assert.ok(!l.term || isTermId(l.term));
      }
      assert.doesNotMatch(dayMissing(v, spy, code), /\{|vd\./);
    }
  }
  const page = ["vd.title", "vd.asof", "vd.more", "vd.last", "vd.failed"]; // day-card.tsx's own words
  assert.deepEqual(Object.keys(enMore).filter((k) => k.startsWith("vd.") && !used.has(k) && !page.includes(k)), [], "no text without a use");
}

/* ---------------- days ahead */
{
  // The HNX indexes stop on Dec 28 (Hanoi): their last level leaves the strip and the briefing's data, also from an older briefing's own strip.
  const has = (at: string) => [coverage("vn", [], [], Date.parse(at)).symbols, planSymbols(stripPlan({ strip: SECTION_STRIPS.vn, quotes: [] } as never, "vn", Date.parse(at)))].map((l) => l.includes("^HNX.VN"));
  assert.deepEqual(has("2026-12-27T16:59:00Z"), [true, true]);
  assert.deepEqual(has("2026-12-27T17:00:00Z"), [false, false]);
  assert.ok(coverage("vn", [], [], Date.parse("2027-01-04")).symbols.includes("^UPCOM.VN"), "UPCoM stays");
  for (const x of Object.values(INDEX_ENDS)) assert.equal(x, HNX_MOVE.at(-1)!.date, "one date for the move and the end of the index");
  assert.deepEqual(FTSE_STEPS.map((s) => new Date(s.date + "T12:00:00Z").getUTCDay()), [5, 5, 5, 5], "Fridays");
  assert.deepEqual(FTSE_STEPS.map((s) => [s.from, s.to]), [[0, 10], [10, 30], [30, 65], [65, 100]]);
  assert.equal(nextFtseStep("2027-03-19")!.to, 30);
  assert.equal(nextFtseStep("2027-03-20")!.to, 65);
  assert.equal(nextFtseStep("2027-09-18"), null);
  assert.deepEqual(vnEvents("2026-12-22", "2027-01-12").map((e) => e.date), HNX_MOVE.map((e) => e.date));
  const step = vnEvents("2027-03-01", "2027-03-31");
  assert.equal(step.length, 1);
  for (const { code } of LANGUAGES) {
    const titles = [...step, ...vnEvents("2026-12-22", "2027-01-12")].map((e) => calTitle(makeT(code), e));
    assert.ok(titles[0].includes("10%") && titles[0].includes("30%"), titles[0]);
    if (code !== "en") for (const e of HNX_MOVE) assert.ok(!titles.includes(e.title), `${code}: ${e.title}`);
    assert.equal(new Set(titles).size, 4);
  }
}

/* ---------------- reading: one read for everyone, the last good number while a source is out */
(async () => {
  assert.equal(freshMs(new Date("2026-12-22T03:00:00Z")), 600_000, "10 minutes in the session");
  assert.equal(freshMs(new Date("2026-12-22T14:00:00Z")), 1_800_000, "30 in the evening");
  assert.equal(freshMs(new Date("2026-12-20T03:00:00Z")), 1_800_000, "and on a Sunday");
  const calls: string[] = [];
  let dead = "";
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    calls.push(url);
    const f = url.includes("cafef") ? "gold" : url.includes("STOCK_HOSE") ? "flow" : url.includes("VNINDEX") ? "index" : url.includes("VNFIN") ? "sectors" : url.includes("commodities") ? "spot" : url.includes("currencies") ? "rate" : url.includes(":desc") ? "bought" : "sold";
    if (dead === "all" || dead === f) throw new Error("refused");
    return new Response(JSON.stringify(fixture(f)));
  }) as typeof fetch;
  try {
    clearVnDay();
    clearDaysLike();
    clearWorldCache();
    const [a, b] = await Promise.all([vnDay(NOW), vnDay(NOW)]);
    assert.equal(a, b, "readers share one read");
    assert.equal(calls.length, 9, "eight parts, and the year of closes that says how common the move is");
    assert.deepEqual(a.missing, []);
    assert.ok(a.top!.bought.length === 5 && calls.some((u) => u.includes("tradingDate:2026-12-22~type:STOCK")));
    await vnDay(new Date(NOW.getTime() + 60_000));
    assert.equal(calls.length, 9, "eight parts, and the year of closes that says how common the move is");
    // CafeF goes out: its last number stands, with its own date.
    dead = "gold";
    const later = await vnDay(new Date(NOW.getTime() + 31 * 60_000));
    assert.equal(later.gold!.sell, 134.5e6);
    // A cold start with CafeF out: every other line, and a new try after a minute.
    clearVnDay();
    const t1 = new Date(NOW.getTime() + 60 * 60_000);
    const cold = await vnDay(t1);
    assert.deepEqual(cold.missing, ["gold"]);
    assert.ok(cold.flow && cold.market && cold.dollar);
    dead = "";
    const n = calls.length;
    assert.deepEqual((await vnDay(new Date(t1.getTime() + 30_000))).missing, ["gold"]);
    assert.deepEqual((await vnDay(new Date(t1.getTime() + 61_000))).missing, []);
    assert.equal(calls.length, n + 1, "only the missing part is read again");
    dead = "all";
    clearVnDay();
    clearWorldCache();
    assert.equal((await vnDay(t1)).missing.length, 5, "all out: an empty snapshot, no error");
    const en = makeT("en");
    assert.equal(await dayView("vn", en, "en"), null, "no number at all: no box, and the date of an index step alone is no reason for one");
    // The 07:00 email and the one-page day take the same lines.
    dead = "sectors";
    clearVnDay();
    const view = (await dayView("vn", en, "en"))!;
    assert.equal(view.title, "Today in Vietnam");
    assert.equal(await dayView("world", en, "en"), null);
    const digest = { section: "vn", language: "en", generatedAt: "2026-12-22T09:00:00Z", provider: "x", news: [], quotes: [], feedErrors: [], analysis: { headline: "H", mood: "mixed", summary: ["One"], events: [], outlook: [], watchNext: [], movers: [] } } as never;
    for (const day of [view, null]) {
      const mail = renderSectionMail("vn", digest, [], en, "en", NOW, HN, day);
      for (const body of [mail.html, mail.text]) {
        assert.equal(body.includes("Today in Vietnam"), !!day);
        assert.doesNotMatch(body, /undefined|\{day|NaN/);
      }
      if (day) for (const l of day.lines) assert.ok(mail.text.includes(l.text.join(" ")) && mail.html.includes(l.value.replace(/&/g, "&amp;")), l.id);
    }
    const slow = globalThis.fetch;
    globalThis.fetch = (() => new Promise(() => {})) as typeof fetch;
    clearVnDay();
    clearWorldCache();
    assert.equal(await dayView("vn", en, "en", 20), null, "slow sources do not hold an email or a page back");
    globalThis.fetch = slow;
    // The route.
    dead = "";
    clearVnDay();
    clearWorldCache(); // the request above never ends, and the next reader would wait with it
    process.env.APP_PASSWORD = "pw";
    const { GET } = await import("../../src/app/api/day/route");
    assert.equal((await GET(new Request("http://localhost/api/day?market=vn"))).status, 401);
    for (const q of ["", "?market=mars"]) assert.equal((await GET(new Request(`http://localhost/api/day${q}`, { headers: { "x-app-password": "pw" } }))).status, 400);
    const ok = await GET(new Request("http://localhost/api/day?market=vn", { headers: { "x-app-password": "pw" } }));
    assert.match(ok.headers.get("cache-control")!, /^private/, "behind a password no shared cache keeps it");
    delete process.env.APP_PASSWORD;
    assert.match((await GET(new Request("http://localhost/api/day?market=vn"))).headers.get("cache-control")!, /s-maxage=(60|300)/);
  } finally {
    globalThis.fetch = real;
  }
  console.log("VN DAY OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
