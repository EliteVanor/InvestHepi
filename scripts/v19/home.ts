/** V_38: the home market: the guess, the exchange's clock, every sentence in every language, sources that do not answer, headlines, and what the account keeps. */
import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

process.env.STORE_DIR = path.join(__dirname, "../../.home-test");
if (existsSync(process.env.STORE_DIR)) rmSync(process.env.STORE_DIR, { recursive: true });
for (const k of ["AUTH_SECRET", "APP_PASSWORD", "VIEWER_PASSWORD", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL", "FINNHUB_API_KEY"]) delete process.env[k];

import { makeT } from "../../src/lib/i18n";
import { HOME_IDS, isHomeChoice, type HomeId } from "../../src/lib/home-id";
import { homeClock, homeLines, homeMissing, signed, type HomeDay } from "../../src/lib/home-lines";
import { HOME_MARKETS, guessHome, marketName } from "../../src/lib/home-markets";
import { HOME_FEEDS, clearHomeDay, homeDay, mixNews, moveContext, withoutRepeats } from "../../src/lib/home-day";
import { CALENDAR_OF_TZ } from "../../src/lib/holidays";
import { LANGUAGES } from "../../src/lib/languages";
import { SESSIONS } from "../../src/lib/markets";
import { playItems, type PlaySource } from "../../src/lib/play-queue";
import { exchangeTz, symLabel } from "../../src/lib/symbols";
import { isTermId } from "../../src/lib/terms/ids";
import type { CurrentQuote } from "../../src/lib/quote-view";

/* ---------------- the guess */
const guesses: [string, string, HomeId][] = [
  ["ja", "Asia/Tokyo", "jp"], ["ja", "America/New_York", "jp"], ["ko", "Asia/Seoul", "kr"], ["vi", "Europe/Berlin", "vn"],
  ["en", "America/Los_Angeles", "us"], ["en", "Europe/London", "gb"], ["en", "Asia/Kolkata", "in"], ["en", "Asia/Calcutta", "in"], ["en", "Asia/Ho_Chi_Minh", "vn"], ["en", "Australia/Sydney", "us"], ["en", "UTC", "us"],
  ["de", "Europe/Berlin", "de"], ["de", "Europe/Vienna", "de"], ["fr", "Europe/Paris", "fr"], ["fr", "Europe/Brussels", "fr"], ["fr", "America/Toronto", "us"],
  ["es", "Europe/Madrid", "es"], ["es", "Atlantic/Canary", "es"], ["es", "America/Mexico_City", "us"], ["es", "America/Bogota", "us"],
  ["zh", "Asia/Shanghai", "cn"], ["zh", "Asia/Hong_Kong", "hk"], ["zh", "Asia/Taipei", "hk"], ["zh", "Asia/Singapore", "hk"], ["zh", "America/Vancouver", "us"],
];
for (const [lang, tz, want] of guesses) assert.equal(guessHome(lang, tz), want, `${lang} in ${tz}`);
assert.ok(isHomeChoice("none") && isHomeChoice("jp") && !isHomeChoice("auto") && !isHomeChoice("xx") && !isHomeChoice(null));
assert.deepEqual(["hk", "gb", "kr"].map((id) => marketName(id as HomeId, "en")), ["Hong Kong", "United Kingdom", "South Korea"]);

/* ---------------- the markets themselves */
for (const id of HOME_IDS) {
  const m = HOME_MARKETS[id];
  assert.ok(SESSIONS[m.tz], `${id}: opening hours`);
  assert.ok(CALENDAR_OF_TZ[m.tz], `${id}: a holiday calendar, so its countdown never promises a closed day`);
  assert.equal(exchangeTz(m.index), m.tz, `${id}: the index runs on the exchange's clock`);
  assert.notEqual(symLabel(m.index), m.index, `${id}: the index has a name`);
  assert.ok(m.companies.length >= 4 && m.companies.length <= 5, id);
  assert.equal(new Set(m.companies.map(([s]) => s)).size, m.companies.length);
}

/* ---------------- open, lunch, closed */
const clock = (id: HomeId, at: string) => {
  const c = homeClock(id, new Date(at));
  return `${c.state} ${c.at.toISOString().slice(0, 16)}`;
};
assert.equal(clock("jp", "2026-12-23T01:00:00Z"), "open 2026-12-23T06:30");
assert.equal(clock("jp", "2026-12-23T03:00:00Z"), "break 2026-12-23T03:30", "Tokyo's lunch break");
assert.equal(clock("jp", "2026-12-22T23:00:00Z"), "closed 2026-12-23T00:00", "before the opening: today");
assert.equal(clock("jp", "2026-12-30T08:00:00Z"), "closed 2027-01-04T00:00", "after the last session of the year");
assert.equal(clock("kr", "2027-01-04T00:30:00Z"), "closed 2027-01-04T01:00", "09:30 on the day Korea opens at 10:00");
assert.equal(clock("kr", "2027-01-04T01:30:00Z"), "open 2027-01-04T06:30");
assert.equal(clock("es", "2026-12-24T11:00:00Z"), "open 2026-12-24T13:00", "Madrid closes at 14:00 on Christmas Eve");
assert.equal(clock("es", "2026-12-24T14:00:00Z"), "closed 2026-12-28T08:00");
assert.equal(clock("cn", "2027-02-04T09:00:00Z"), "closed 2027-02-15T01:30", "Shanghai's lunar new year");
assert.equal(clock("in", "2026-12-23T04:00:00Z"), "open 2026-12-23T10:00");
assert.equal(clock("us", "2026-12-19T15:00:00Z"), "closed 2026-12-21T14:30", "a Saturday");

/* ---------------- sentences */
const at = "2026-12-22T23:16:00Z";
const now = Date.parse(at);
const jp: HomeDay = {
  market: "jp", at, missing: [],
  index: { symbol: "^N225", price: 61013.6, changePct: -0.692, session: "2026-12-22", live: false, source: "Eastmoney", context: { k: 22, n: 29, usual: 2.5 } },
  money: { value: 161.63, changePct: -0.0927, date: "2026-12-21", source: "VNDirect" },
  companies: [{ symbol: "TM", name: "Toyota", changePct: 1.6, session: "2026-12-22" }],
};
const en = (d: HomeDay, when = now) => homeLines(d, makeT("en"), "en", when).map((l) => `${l.value} | ${l.text.join(" ")}`);
assert.deepEqual(en(jp), [
  "61,014 | The Nikkei 225 fell 0.7% to 61,014 on Tue, Dec 22. An ordinary move: on 22 of the 29 trading days before, it moved 2.5% or less.",
  "161.63 Japanese yen | 1 US dollar costs 161.63 Japanese yen, 0.1% less than the trading day before (Mon, Dec 21).",
]);
assert.match(homeLines(jp, makeT("ja"), "ja", now)[0].text[0], /^日経平均株価は12月22日/, "the name people at home use");
const de: HomeDay = { market: "de", at, missing: ["news"], index: { symbol: "^GDAXI", price: 25939.93, changePct: 1.865, session: "2026-12-22", live: false, source: "Eastmoney", context: { k: 26, n: 30 } }, money: { value: 1.07, changePct: 0.3, date: "2026-12-21", source: "VNDirect" } };
assert.deepEqual(en(de), ["25,940 | The DAX rose 1.9% to 25,940 on Tue, Dec 22. A bigger move than on 26 of the 30 trading days before.", "1.07 US dollars | 1 euro costs 1.07 US dollars, 0.3% more than the trading day before (Mon, Dec 21)."], "no digits the source does not have");
assert.match(en({ ...de, market: "gb", money: { value: 1.2772, changePct: -0.13, date: "2026-12-18", source: "VNDirect" } })[1], /^1\.2772 US dollars \| 1 British pound costs 1\.2772/);
assert.match(en({ ...jp, market: "kr", money: { value: 1335.05, changePct: 0, date: "2026-12-21", source: "VNDirect" } })[1], /costs 1,335 South Korean won, about the same as/);
const live: HomeDay = { ...jp, index: { symbol: "^N225", price: 61100, changePct: 0.01, session: "2026-12-23", live: true, source: "Eastmoney" } };
assert.match(en(live, Date.parse("2026-12-23T01:00:00Z"))[0], /has hardly moved so far today\. It stands at 61,100\.$/);
assert.match(en(live, Date.parse("2026-12-24T01:00:00Z"))[0], /on Wed, Dec 23/, "a copy kept without a network is not called today");
const late: HomeDay = { market: "kr", at, missing: [], index: { symbol: "^KS11", price: 5290.34, changePct: 2.72, session: "2026-12-21", live: false, source: "VNDirect" } };
assert.match(en(late)[0], /rose 2\.7% to 5,290 on Mon, Dec 21\. The numbers for Tue, Dec 22 are not here yet: the source for this index is a day late\.$/);
assert.doesNotMatch(en(late, Date.parse("2026-12-22T01:00:00Z"))[0], /not here yet/, "Tuesday's session is still on: Monday is the newest one");
assert.deepEqual(homeLines({ market: "in", at, missing: ["index", "news"] }, makeT("en"), "en", now), [], "nothing to say, nothing said");
assert.equal(homeMissing({ market: "in", at, missing: ["index", "news"] }, makeT("en"), "en"), "No number right now for: Nifty 50, Headlines.");
assert.equal(homeMissing(jp, makeT("en"), "en"), "");
assert.deepEqual([signed(1.23, "en"), signed(-0.66, "en"), signed(0.01, "en"), signed(-0.01, "en")], ["+1.2%", "-0.7%", "0.0%", "0.0%"]);
for (const { code } of LANGUAGES)
  for (const id of HOME_IDS)
    for (const changePct of [1.2, -1.2, 0])
      for (const isLive of [false, true]) {
        const t = makeT(code);
        const d: HomeDay = { market: id, at, missing: ["index", "money", "companies", "news"], index: { symbol: HOME_MARKETS[id].index, price: 5000, changePct, session: "2026-12-22", live: isLive, source: "Eastmoney", context: changePct ? { k: 20, n: 22 } : { k: 20, n: 22, usual: 1 } }, money: { value: 7.83, changePct, date: "2026-12-21", source: "VNDirect" } };
        const lines = homeLines(d, t, code, Date.parse("2026-12-22T05:00:00Z"));
        assert.equal(lines.length, HOME_MARKETS[id].money ? 2 : 1);
        for (const s of [...lines.flatMap((l) => [l.value, l.label, ...l.text]), homeMissing(d, t, code)]) {
          assert.ok(!/[{}]|undefined|NaN|\.\./.test(s), `${code} ${id}: ${s}`);
          assert.ok(!/\u2014/.test(s), s);
        }
        assert.ok(lines.every((l) => isTermId(l.term)));
        assert.ok(marketName(id, code).length > 1);
      }

/* ---------------- an ordinary move or not */
const q = (changePct: number) => ({ symbol: "^N225", price: 100, prevClose: 100, changePct, session: "2026-12-22", stale: false }) as CurrentQuote;
const closes = Array.from({ length: 24 }, (_, i) => [new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), i % 2 ? 101 : 100] as [string, number]);
assert.deepEqual(moveContext(q(0.5), closes), { k: 23, n: 23, usual: 1 });
assert.deepEqual(moveContext(q(-3), closes), { k: 23, n: 23 });
assert.equal(moveContext(q(-3), closes.slice(0, 8)), null, "too few days to say");
assert.deepEqual(withoutRepeats("GBPUSD=X", [["2026-12-17", 1.2789], ["2026-12-18", 1.2772], ["2026-12-21", 1.2772]]).at(-1), ["2026-12-18", 1.2772], "the table was not updated: the older date is the true one");
assert.equal(withoutRepeats("VND=X", [["2026-12-18", 26123], ["2026-12-21", 26123]]).length, 2);

/* ---------------- headlines */
const n = (title: string, hoursAgo: number, source = "A") => ({ title, link: `https://x.test/${title}`, source, at: new Date(now - hoursAgo * 3600_000).toISOString(), lang: "en" });
assert.deepEqual(mixNews([[n("a1", 1), n("a2", 60), n("a3", 3)], [n("b1", 2), n("a1", 2)]], now).map((x) => x.title), ["a1", "b1", "a3"], "one from each in turn, nothing older than two days, no title twice");
assert.equal(mixNews([Array.from({ length: 20 }, (_, i) => n(`t${i}`, 1))], now).length, 6);
for (const f of Object.values(HOME_FEEDS).flat()) assert.ok(!/news\.google|yahoo|euronews/.test(f!.url), `${f!.url}: its terms do not allow a public page`);

/* ---------------- the page read aloud: World starts at home */
const digest = { section: "world", language: "en", news: [], stories: [], plainStories: [{ id: "s", title: "T", outlets: ["A"] }], analysis: { events: [] } } as never;
const src = (section: string): PlaySource => ({ digest: { ...(digest as object), section } as never, reading: "quick", lang: "en", top: ["H"], topLang: "en", day: { title: "Japan", lines: [{ label: "Nikkei 225", text: ["Up."] }] } });
assert.deepEqual(playItems("day", src("world"), makeT("en")).map((i) => i.id), ["day", "hero", "s"]);
assert.deepEqual(playItems("day", src("us"), makeT("en")).map((i) => i.id), ["hero", "day", "s"]);

(async () => {
  /* ---------------- sources that do not answer */
  const asked: string[] = [];
  const later = new Date("2026-12-22T23:16:00Z");
  let bbc: () => Response = () => new Response("", { status: 500 });
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    asked.push(url);
    if (url.includes("bbci")) return bbc();
    throw new Error("no answer");
  }) as typeof fetch;
  const feedAsks = () => asked.filter((u) => u.includes("bbci")).length;
  const all = await homeDay("jp", later);
  assert.deepEqual([...all.missing].sort(), ["companies", "index", "money", "news"], "nothing answers: the block names what is missing, and there is an answer");
  assert.equal(homeLines(all, makeT("en"), "en", now).length, 0);
  const fr = await homeDay("fr", later);
  assert.ok(!fr.missing.includes("news") && !fr.news, "a market without a source is not reported as a failure");

  const item = (title: string) => `<item><title>${title}</title><link>https://bbc.test/${title}</link><pubDate>${new Date(now - 3600_000).toUTCString()}</pubDate></item>`;
  bbc = () => new Response(`<rss><channel>${item("日銀が利上げ")}${item("ホッキョクグマ2頭を射殺")}${item("トヨタが工場を新設")}<item><title>No date</title><link>https://bbc.test/x</link></item></channel></rss>`);
  clearHomeDay();
  const up = await homeDay("jp", later);
  assert.deepEqual(up.news!.map((x) => [x.title, x.source, x.lang]), [["日銀が利上げ", "BBC News Japan", "ja"], ["トヨタが工場を新設", "BBC News Japan", "ja"]], "titles about money with a date, their source and language; no text of the article");
  const min = (m: number) => new Date(later.getTime() + m * 60_000);
  bbc = () => new Response("", { status: 429, headers: { "retry-after": "7200" } });
  let before = feedAsks();
  assert.equal((await homeDay("jp", min(20))).news!.length, 2, "a refusal: the last good list stays");
  assert.equal(feedAsks(), before + 1);
  before = feedAsks();
  await homeDay("jp", min(60));
  await homeDay("jp", min(120));
  assert.equal(feedAsks(), before, "it asked for two hours of rest and gets them");
  await homeDay("jp", min(150));
  assert.equal(feedAsks(), before + 1);
  assert.deepEqual((await homeDay("jp", min(60 * 50))).missing.includes("news"), true, "two-day-old headlines are not today's");

  /* ---------------- headlines about money only, from feeds of all news (recorded on production, Dec 22 2026) */
  const { isMoneyNews } = await import("../../src/lib/money-news");
  const YES: [string, string][] = [
    ["ko", "이란, 에너지 부족으로 한 달 만에 3번째 '공공부문 셧다운' 조치 돌입"], ["ko", "미 의회, '엔비디아 스캔들' 이후 AI 반도체 수출 규제 법안 통과"], ["ko", "캐나다 정부가 시민들에게 '현금 보유' 당부하는 이유"],
    ["ja", "米議会、AI半導体の輸出規制強化法案を可決 エヌビディアのスキャンダル受け"], ["zh-Hant", "美國國會通過「史上最強」AI晶片出口管制法案 對中國意味著甚麼？"], ["zh-Hant", "保留標籤、立即轉售：如何靠不想要的聖誕禮物賺錢"], ["en", "India's inflation falls to 2%"],
  ];
  const NO: [string, string][] = [
    ["ko", "'동물 짓밟기 영상' 위해 햄스터 여러 마리 죽인 남성, 일본서 징역형"], ["ko", "사상 첫 대법원장 탄핵심판 본격화…앞으로 어떻게 진행되나?"], ["ja", "意識ない妻を他人にレイプさせ撮影、インターネットで公開……元夫に終身刑 イギリス"], ["ja", "流氷で流れ着いた？ ホッキョクグマ2頭を住民の安全のため射殺、アイスランド"],
    ["zh-Hant", "「我在派對上感到恐慌」：如何應對聖誕節社交焦慮"], ["en", "Drug-carrying drones leave India's Punjab gripped by fear and addiction"], ["en", "Stokes named Kolkata Knight Riders captain"],
  ];
  for (const [l, h] of YES) assert.ok(isMoneyNews(h, l), h);
  for (const [l, h] of NO) assert.ok(!isMoneyNews(h, l), h);
  assert.ok(isMoneyNews("Alles", "de"), "a language without a list is not filtered");
  bbc = () => new Response(`<rss><channel>${item("ホッキョクグマ2頭を射殺")}</channel></rss>`);
  clearHomeDay();
  const quiet = await homeDay("jp", later);
  assert.ok(quiet.news?.length === 0 && !quiet.missing.includes("news"), "the feed answered with nothing about money: said as that, not as a failure");
  bbc = () => new Response(`<rss><channel><item><title>美國經濟放緩</title><link>https://www.bbc.com/zhongwen/articles/c5/trad?at_medium=RSS</link><pubDate>${new Date(now - 3600_000).toUTCString()}</pubDate></item></channel></rss>`);
  const cn = (await homeDay("cn", later)).news![0];
  assert.deepEqual([cn.link, cn.lang], ["https://www.bbc.com/zhongwen/articles/c5/simp?at_medium=RSS", "zh-Hant"]);

  /* ---------------- quotes that never come: the last daily close after 5 s, not a block that waits (production took 13 s for Seoul) */
  clearHomeDay();
  const realFetch = globalThis.fetch;
  const rows = Array.from({ length: 12 }, (_, i) => ({ tradingDate: `2026-12-${String(10 + i).padStart(2, "0")}`, date: `2026-12-${String(10 + i).padStart(2, "0")}`, close: 5000 + i * 10, open: 5000, high: 5200, low: 4900 }));
  globalThis.fetch = ((u: unknown) => (String(u).includes("api-finfo") ? Promise.resolve(Response.json({ data: rows.map((r) => ({ ...r, code: /code:([^,~]+)/.exec(decodeURIComponent(String(u)))![1] })) })) : String(u).includes("bbci") ? Promise.reject(new Error("no answer")) : new Promise(() => {}))) as typeof fetch;
  const began = Date.now();
  const kr = await homeDay("kr", later);
  assert.ok(Date.now() - began < 8000, `${Date.now() - began} ms`);
  assert.deepEqual([kr.index?.price, kr.index?.session, kr.index?.live, kr.index?.source, kr.index?.changePct.toFixed(2)], [5110, "2026-12-21", false, "VNDirect", "0.20"]);
  globalThis.fetch = realFetch;

  /* ---------------- Yahoo's previous close, two sessions old for the DAX (recorded Dec 22 2026, 23:30 UTC) */
  const Q = await import("../../src/lib/quote");
  (await import("../../src/lib/yahoo")).resetYahoo(); // it rests after the silence above
  const spark = { timestamp: [1797926400, 1797957000], previousClose: 25464.9, chartPreviousClose: 25464.9, fulldayChange: 152.959, fulldayPrice: 25939.93, close: [25800, 25939.93] };
  globalThis.fetch = (async (u: unknown) => (String(u).includes("/spark") ? Response.json({ "^GDAXI": spark, "BTC-USD": { ...spark, previousClose: 25900, chartPreviousClose: 25900 } }) : new Response("", { status: 404 }))) as typeof fetch;
  const [dax, btc] = await Q.currentQuotes(["^GDAXI", "BTC-USD"], { now: new Date("2026-12-22T23:30:00Z") });
  assert.equal(dax.changePct.toFixed(2), "0.59", "measured from Dec 21 (25,786.97), not from Dec 18");
  assert.equal(btc.prevClose, 25900, "a coin's change is over 24 hours, so its own previous close stays");

  // Recorded Dec 23 2026, 04:15 UTC: the price line is Dec 22's, the summary fields still Dec 21's. +0.20% was shown, -0.45% is right.
  Q.clearQuoteCaches();
  const spx = { timestamp: [1797949800, 1797972900], previousClose: 7301.33, chartPreviousClose: 7301.33, fulldayChange: 47.83, fulldayPrice: 7349.16, close: [7340, 7315.88] };
  globalThis.fetch = (async (u: unknown) => (String(u).includes("/spark") && String(u).includes("range=1d") ? Response.json({ "^GSPC": spx }) : new Response("", { status: 404 }))) as typeof fetch;
  const at = new Date("2026-12-23T04:15:00Z");
  assert.equal((await Q.currentQuotes(["^GSPC"], { now: at }))[0].changePct.toFixed(2), "-0.45", "no daily table: the summary price is the close before");
  Q.clearQuoteCaches();
  // The daily table has the trading day before: it decides, whatever the summary says.
  const days = ["2026-12-17", "2026-12-18", "2026-12-21"].map((d) => Date.parse(`${d}T14:30:00Z`) / 1000);
  globalThis.fetch = (async (u: unknown) => {
    const url = String(u);
    if (url.includes("/spark")) return Response.json({ "^GSPC": url.includes("range=1d") ? { ...spx, fulldayPrice: 7316, fulldayChange: 14.7 } : { timestamp: days, close: [7196.6, 7301.33, 7349.16], chartPreviousClose: 7000 } });
    return new Response("", { status: 404 });
  }) as typeof fetch;
  assert.equal((await Q.currentQuotes(["^GSPC"], { now: at }))[0].prevClose, 7349.16);
  Q.clearQuoteCaches();

  /* ---------------- the stand-in copy of an index: few writes, and none lost when the source stops */
  const E = await import("../../src/lib/eastmoney");
  const { getJSON } = await import("../../src/lib/store");
  const realNow = Date.now;
  let ms = Date.parse("2026-12-22T09:00:00Z");
  Date.now = () => ms;
  E.clearEmCache();
  let price = 100;
  let answers = true;
  const bj = (t: number) => new Date(t + 8 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
  globalThis.fetch = (async () => (answers ? Response.json({ data: { preClose: 99, trends: [0, 1, 2].map((i) => `${bj(ms - (3 - i) * 60_000)},${price + i}`) } }) : new Response("", { status: 429 }))) as typeof fetch;
  const stored = async () => (await getJSON<{ fetchedAt: number }>("em:^FTSE"))?.fetchedAt;
  const first = ms;
  await E.emSession("^FTSE");
  assert.equal(await stored(), first);
  ms += 5 * 60_000;
  price = 200;
  assert.equal((await E.emSession("^FTSE"))!.last, 202);
  assert.equal(await stored(), first, "five minutes later: no second write");
  answers = false;
  ms += 2 * 60_000;
  const standIn = (await E.emSession("^FTSE"))!;
  assert.deepEqual([standIn.last, standIn.savedAt], [202, ms - 2 * 60_000], "the source stops: the newest copy stands in, not the older stored one");
  answers = true;
  ms += 30 * 60_000;
  await E.emSession("^FTSE");
  assert.equal(await stored(), first, "half an hour: the previous close in it is still right, so not written (V_46)");
  ms += 30 * 60_000;
  await E.emSession("^FTSE");
  assert.equal(await stored(), ms, "an hour and a new price: written");
  Date.now = realNow;
  E.clearEmCache();

  /* ---------------- the World email starts at home; the closing days as a calendar file */
  const { homeView } = await import("../../src/lib/day-view");
  const { renderSectionMail } = await import("../../src/lib/alerts");
  clearHomeDay();
  globalThis.fetch = (async (u: unknown) => (String(u).includes("/spark") ? Response.json({ "^GDAXI": spark }) : new Response("", { status: 404 }))) as typeof fetch;
  const view = (await homeView("de", makeT("de"), "de", new Date("2026-12-22T23:30:00Z")))!;
  assert.equal(view.title, "Dein Heimatmarkt: Deutschland");
  assert.match(view.lines[0].text[0], /^Der DAX stieg am Di\., 22\. Dez\. um 0,6\s%/);
  const mail = renderSectionMail("world", { section: "world", language: "de", generatedAt: at, provider: "x", news: [], quotes: [], feedErrors: [], analysis: { headline: "H", mood: "mixed", summary: [], events: [], outlook: [], watchNext: [], movers: [] } } as never, [], makeT("de"), "de", new Date(at), "Europe/Berlin", view);
  assert.ok(mail.text.includes("Dein Heimatmarkt: Deutschland") && mail.html.includes("25.940"));
  clearHomeDay();
  globalThis.fetch = (async () => new Response("", { status: 404 })) as typeof fetch;
  assert.equal(await homeView("cn", makeT("de"), "de", new Date("2026-12-23T23:30:00Z")), null, "no number: no box");
  const { closingDays } = await import("../../src/lib/market-breaks");
  assert.deepEqual(closingDays("Europe/Madrid", "2026-12-23").slice(0, 4), [{ date: "2026-12-24", at: "14:00", provisional: false }, { date: "2026-12-25", provisional: false }, { date: "2026-12-31", at: "14:00", provisional: false }, { date: "2027-01-01", provisional: false }]);
  const ics = await (await import("../../src/app/api/home/ics/route")).GET(new Request("http://t/api/home/ics?market=kr&lang=ko"));
  const file = (await ics.text()).replace(/\r\n /g, "");
  assert.match(file, /SUMMARY:증권거래소 휴장: 대한민국/);
  assert.equal((await (await import("../../src/app/api/home/ics/route")).GET(new Request("http://t/api/home/ics?market=zz"))).status, 400);

  /* ---------------- a sheet opened from inside a card must not stay inside it (the card's blur traps fixed elements) */
  const { readFileSync } = await import("node:fs");
  assert.match(readFileSync("src/components/primitives.tsx", "utf8"), /createPortal\(sheet, document\.body\)/, "the walk \"Yuki: opens World\" checks it in a browser");

  /* ---------------- the route and the account */
  const { GET } = await import("../../src/app/api/home/route");
  assert.equal((await GET(new Request("http://t/api/home?market=xx"))).status, 400);
  assert.equal((await GET(new Request("http://t/api/home"))).status, 400);
  assert.equal((await GET(new Request("http://t/api/home?market=kr"))).status, 200);
  const S = await import("../../src/app/api/settings/route");
  const put = (body: unknown) => S.PUT(new Request("http://t/api/settings", { method: "PUT", body: JSON.stringify(body) }));
  assert.equal((await put({ home: "auto" })).status, 400, "a guess is never saved as a choice");
  assert.equal((await put({ home: "mars" })).status, 400);
  assert.equal((await (await put({ home: "kr" })).json()).home, "kr");
  assert.equal((await (await put({ reading: "calm" })).json()).home, "kr", "another setting leaves it alone");
  assert.equal((await (await put({ home: "none" })).json()).home, "none");
  rmSync(process.env.STORE_DIR!, { recursive: true, force: true });
  console.log("HOME OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
