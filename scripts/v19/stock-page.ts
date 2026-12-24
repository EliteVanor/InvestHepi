/**
 * V_39: a company's page. What the numbers mean (facts.ts, lines.ts), which headlines and calls belong to it and what they cost
 * (page.ts, names.ts), two companies side by side (compare.ts), and the words in 8 languages.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeFetch, FAKE_URL, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-23T08:30:00Z"); // 15:30 Hanoi, the session is over; New York is closed
simEnv();
process.env.FINNHUB_API_KEY = "test-key";
process.env.AUTH_SECRET = "x";
process.env.AUTH_GOOGLE_ID = "x";
process.env.AUTH_GOOGLE_SECRET = "x";

const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
const listed = Array.from({ length: 150 }, (_, i) => ({ code: `A${String(i).padStart(2, "0")}`, shortName: `Cong ty ${i}`, companyName: `Công ty ${i}`, floor: "HOSE", type: "STOCK" }));
listed.push({ code: "PNJ", shortName: "Vàng Phú Nhuận", companyName: "Công ty Cổ phần Vàng bạc Đá quý Phú Nhuận", floor: "HOSE", type: "STOCK" });
let refusing = false;
let dead = false;
const asked: string[] = [];
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) return refusing ? json({ error: "ERR max requests limit exceeded." }, 400) : fakeFetch(input, init);
  asked.push(url);
  if (url.includes("status:DELISTED")) return json({ data: [{ code: "FLC", shortName: "Tập đoàn FLC", floor: "UPCOM", delistedDate: "2025-12-31" }, ...Array.from({ length: 60 }, (_, i) => ({ code: `X${String(i).padStart(2, "0")}`, shortName: "x", floor: "HNX", delistedDate: "2020-01-01" }))] });
  if (url.includes("status:LISTED")) return json({ data: listed });
  if (url.includes("/industry_classification")) return json({ data: [{ industryCode: "5300", codeList: listed.map((l) => l.code).join(",") }] });
  if (url.includes("company-news")) return json([{ headline: "Nvidia sells more", url: "https://example.org/n", source: "Reuters", datetime: 1766500000 }, { headline: "x", url: "javascript:alert(1)", datetime: 1766500000 }, { headline: "", url: "https://example.org/m", datetime: 1766500000 }]);
  if (dead) return json({}, 503);
  if (url.includes("/foreigns")) return json({ data: [{ tradingDate: "2026-12-23", buyVal: 10e9, sellVal: 32e9, totalRoom: 300, currentRoom: 129 }, { tradingDate: "2026-12-22", buyVal: 5e9, sellVal: 1e9, totalRoom: 300, currentRoom: 130 }] });
  return json({}, 503);
}) as typeof fetch;

(async () => {
  const F = await import("../../src/lib/stock/facts");
  const L = await import("../../src/lib/stock/lines");
  const P = await import("../../src/lib/stock/page");
  const { namesCompany } = await import("../../src/lib/stock/names");
  const { sideBySide } = await import("../../src/lib/stock/compare");
  const { STOCK_WORDS } = await import("../../src/lib/stock/words");
  const { stockPath } = await import("../../src/lib/stock/path");
  const { whoIs } = await import("../../src/lib/stock/who");
  const { mentionsIn } = await import("../../src/lib/mentions");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const store = await import("../../src/lib/store");
  const now = new Date();
  const who = async (s: string) => {
    const r = await whoIs(s, () => true);
    assert.ok(r.kind === "ok", s);
    return r.who;
  };

  /* ---- names in headlines: a name is a word, never part of one */
  assert.equal(mentionsIn("Artificial intelligence spending keeps climbing", "INTC"), false, "Intel is not in intelligence");
  assert.equal(mentionsIn("Intel's new chief cuts jobs", "INTC"), true);
  assert.equal(mentionsIn("Nvidia beats estimates", "NVDA"), true);
  const target = await who("TGT");
  assert.equal(namesCompany("Fed holds to its inflation target", target), false, "a name that is an everyday word counts only as a code");
  assert.equal(namesCompany("Shares of (NYSE: TGT) slide", target), true);

  const { firmsIn, withFirms } = await import("../../src/lib/stock/firms");
  const firms = (t: string) => firmsIn(t).map(([s]) => s);
  assert.deepEqual(firms("Hòa Phát, Vingroup dẫn đầu").sort(), ["HPG.VN", "VIC.VN"]);
  assert.deepEqual(firmsIn("Meta fined by EU"), [["META", "Meta"]], "the short name on the link");
  for (const t of ["Amazon rainforest fires spread", "Harrison Ford returns", "JD Vance speaks in Ohio", "Universities in HP should get funds", "Fed target unchanged as visa rules shift", "Delta variant returns", "Giá heo hơi hôm nay"]) assert.deepEqual(firms(t), [], t);
  // Found on the live site on Dec 23 2026: a broker in Hanoi linked to Home Depot, and stock tips stood above the day's reports.
  assert.deepEqual(firms("HoSE chuẩn bị đón thêm 'bom tấn': Chứng khoán HD nộp hồ sơ"), []);
  assert.deepEqual(firms("HD and Lowe's report results"), ["HD", "LOW"]);
  assert.deepEqual(firms("Cổ phiếu HD của Home Depot giảm"), ["HD"]);
  assert.deepEqual(firms("HDB báo lãi quý 4"), ["HDB.VN"]);
  const { isTip, speaksOfMove } = await import("../../src/lib/stock/headline");
  for (const t of ["5 Best AI Stocks to Buy for 2027 as Michael Burry Bets on an Nvidia Rebound", "Synopsys (SNPS) Could Be a Big AI Winner in 2027 as Michael Burry Bets on Nvidia’s Rebound", "Is Nvidia Stock A Buy Right Now?", "Nvidia vs. Broadcom: Which Artificial Intelligence (AI) Chip Stock Is the Better Buy Into 2027?", "Michael Burry Is Betting on Nvidia’s Rebound. Is Astera Labs (ALAB) the Next AI Stock to Watch?", "KLA Corp. (KLAC): Why This AI Chip Winner Could Keep Soaring in 2027 as Michael Burry Bets on Nvidia", "5 Non-Tech Stocks That Beat Nvidia Over the Last 5 Years", "Even If We Exclude Its Dividends, Valero Energy (VLO) Still Beats Nvidia’s 5-Year Total Return"]) assert.ok(isTip(t), t);
  for (const t of ["Nvidia Falls 4% as Congress Passes Chip Export Curbs: Schumer Warns of “The First Step of Many”", "S&P cuts Nvidia credit rating, slaps negative outlook amid governance concerns", "Apple to buy a chip maker for $2 billion", "Stock Market Today, Dec. 22: Nvidia Slides After Congress Passes Tighter Chip-Export Rules", "Nvidia Export Rules Put These US AI Infrastructure Stocks On Watch", "Ford stock drops after recall", "Boeing could be fined over delays", "Vinamilk mua lại cổ phiếu quỹ"]) assert.ok(!isTip(t), t);
  for (const t of ["Nvidia and AMD Slide as Congress Tightens AI Chip Export Rules", "Nasdaq tanks, Nvidia slides", "Cổ phiếu PNJ lao dốc", "Hòa Phát tăng trần"]) assert.ok(speaksOfMove(t), t);
  for (const t of ["Jensen Huang promises changes at Nvidia", "PNJ bổ nhiệm Phó Tổng Giám đốc"]) assert.ok(!speaksOfMove(t), t);
  assert.deepEqual(withFirms([{ id: "1", title: "Apfel", titleOrig: "Apple cuts prices", link: "https://e.org", source: "x", publishedAt: "" }])[0].firms, [["AAPL", "Apple"]], "read as published, not as translated");

  /* ---- the facts */
  const today = "2026-12-23";
  const events = F.parseEvents(
    { data: [
      { type: "DIVIDEND", effectiveDate: "2026-12-10", actualDate: "2027-01-15", dividend: 1000 },
      { type: "DIVIDEND", effectiveDate: "2026-12-10", actualDate: "2027-01-15", dividend: 1000 },
      { type: "DIVIDEND", effectiveDate: "2027-01-05", dividend: 0 },
      { type: "DIVIDEND", effectiveDate: "2025-01-05", dividend: 500 },
      { type: "DIVIDEND", effectiveDate: "2024-01-05", dividend: 500 },
      { type: "DIVIDEND", effectiveDate: "2023-01-05", dividend: 500 },
    ] },
    today,
  );
  assert.deepEqual(events.map((e) => e.date), ["2026-12-10", "2025-01-05", "2024-01-05"], "once each, none without a size, the last two of the past, and money still on its way");
  assert.deepEqual(F.parseRoom({ data: [{ tradingDate: "2026-12-22", totalRoom: 0, currentRoom: 0 }, { tradingDate: "2026-12-21", totalRoom: 100, currentRoom: 40 }] }), { date: "2026-12-21", left: 40, max: 100 });
  assert.equal(L.roomUsed({ date: today, left: 40, max: 100 }), 60);
  const ratio = (o: Record<string, number>) => F.parseRatios({ data: Object.entries(o).map(([itemCode, value]) => ({ itemCode, value, reportDate: today })) });
  assert.equal(ratio({ "51006": -3, "53007": -900, "51012": 1.2 })?.pe, undefined, "a loss has no price-to-profit ratio");
  assert.equal(ratio({}), null);
  assert.deepEqual(F.parseNotices({ data: [{ newsTitle: "x", newsDate: today, newsUrl: "https://hsx.vn.evil.test/a" }, { newsTitle: "y", newsDate: today, newsUrl: "https://www.hsx.vn/a" }] }).map((n) => n.title), ["y"], "only the exchanges' own addresses");
  const filing = (doc: string, acc = "0001045810-26-000001") => F.parseFilings({ filings: { recent: { form: ["10-Q", "4"], filingDate: [today, today], accessionNumber: [acc, acc], primaryDocument: [doc, doc], items: ["", ""] } } }, 1045810);
  assert.deepEqual(filing("a.htm").map((f) => f.url), ["https://www.sec.gov/Archives/edgar/data/1045810/000104581026000001/a.htm"]);
  assert.deepEqual([filing("../../x"), filing("a.htm", "../1")], [[], []]);
  assert.equal(F.marketIndex({ symbol: "SHS.VN", floor: "HNX" }, new Date("2026-12-23T03:00:00Z")), "^HNX.VN");
  assert.equal(F.marketIndex({ symbol: "SHS.VN", floor: "HNX" }, new Date("2026-12-29T03:00:00Z")), "^VNINDEX.VN", "HNX-Index ends on Dec 28 2026");

  /* ---- what moved with it */
  const beside = (market?: number, group?: number) => ({ ...(market != null ? { market: { symbol: "^GSPC", pct: market } } : {}), ...(group != null ? { group: { symbol: "SMH", pct: group } } : {}) });
  assert.equal(L.verdict(0.1, beside(1, 1)), "still");
  assert.equal(L.verdict(-4.6, beside(-4, -4.7)), "market");
  assert.equal(L.verdict(-4.6, beside(-0.45, -4.7)), "group");
  assert.equal(L.verdict(-4.6, beside(undefined, -4.7)), null, "nothing is said about a market that was not read");
  assert.equal(L.verdict(-4.6, undefined), null);
  assert.doesNotMatch(STOCK_WORDS.en.verdict.group, /did not/, "the S&P 500 fell 0.45% the day Nvidia fell 4.6%: it did move");

  /* ---- two companies */
  const bars = (days: string[], c: (i: number) => number) => days.map((d, i) => ({ t: Date.parse(`${d}T05:00:00Z`) / 1000, c: c(i) }));
  const days = Array.from({ length: 20 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
  const two = sideBySide(bars(days, (i) => 100 + i), "Asia/Ho_Chi_Minh", bars(days.filter((_, i) => i !== 0 && i !== 7), (i) => 50 + i), "Asia/Ho_Chi_Minh");
  assert.ok(two && two.days.length === 18 && two.a[0] === 100 && two.b[0] === 100 && !two.days.includes(days[7]), "only days on which both traded, both from 100");
  assert.equal(sideBySide(bars(days.slice(0, 5), () => 1), "UTC", bars(days, () => 1), "UTC"), null, "a week is too short to draw");

  /* ---- news and calls, and what a view costs */
  const item = (id: string, title: string, publishedAt: string, o = {}) => ({ id, title, link: `https://example.org/${id}`, source: "VnExpress", publishedAt, ...o });
  const news = [
    item("a", "PNJ báo lãi giảm trong tháng 11", "2026-12-23T02:00:00.000Z", { alsoIn: ["CafeF", "VnExpress"] }),
    item("b", "Giá vàng hôm nay: PNJ mua vào 150 triệu", "2026-12-23T01:00:00.000Z"),
    item("c", "PNJ mở thêm cửa hàng", "2026-12-20T01:00:00.000Z"),
    item("d", "Chứng khoán đi ngang", "2026-12-23T02:00:00.000Z"),
    item("e", "PNJ: tin không có ngày", "2026-12-23T02:00:00.000Z", { undated: true }),
  ];
  await store.setJSON("news:vn", { at: "2026-12-23T08:20:00.000Z", updatedAt: "2026-12-23T08:20:00.000Z", items: news });
  const used = async <R,>(fn: () => Promise<R>) => {
    const s = snap();
    const v = await fn();
    return { v, n: since(s).total };
  };
  const pnj = await who("PNJ.VN");
  P.clearStockPage();
  const first = await used(async () => ({ news: await P.stockNews(pnj, "vi", now), calls: await P.stockCalls("PNJ.VN", "vi", now) }));
  assert.ok(first.n <= 2, `a view is at most two store commands, was ${first.n}`);
  assert.deepEqual(first.v.news.why.map((n) => n.title), [news[0].title], "since the close before the last session, with a date, and not a price board");
  assert.deepEqual(first.v.news.why[0].also, ["CafeF"], "the outlet itself is not one of the others");
  assert.deepEqual(new Set(first.v.news.older.map((n) => n.title)), new Set([news[1].title, news[2].title, news[4].title]));
  assert.equal(first.v.news.sinceDay, "2026-12-22");
  assert.deepEqual(first.v.calls, { down: false, list: [], rate: null });

  // The same story with a card in two sections is one line.
  const card = (section: string) => ({ section, generatedAt: "2026-12-23T07:00:00.000Z", language: section === "vn" ? "vi" : "en", provider: "gemini:x", news: [], quotes: [], analysis: { headline: "", summary: [], events: [], outlooks: [] }, stories: [{ id: "s1", scope: section, kind: "important", lang: "en", explainedAt: "2026-12-23T07:00:00.000Z", title: "PNJ sells less gold", outlets: ["A"], what: "x", why: "x", markets: [{ symbol: "PNJ.VN", direction: "down", text: "x" }], world: "", past: null, concepts: [], memberIds: [] }] });
  await store.setJSON("digest:world:en", card("world"));
  await store.setJSON("digest:us:en", card("us"));
  P.clearStockPage();
  assert.equal((await P.stockNews(pnj, "en", now)).cards.length, 1);
  P.clearStockPage();
  await P.stockNews(pnj, "vi", now);

  /* ---- a story that went on for days (V_47): three at most, once, and no read for a company without one */
  const step = (id: string, day: number, title: string, sym: string[]) => ({ id, at: `2026-12-${day}T03:00:00.000Z`, title, line: `${title}.`, watch: "x", sym, sign: { lang: "vi", n: [], w: ["x"] } });
  const thread = (id: string, sym: string[]) => ({ id, steps: [step(id, 12, `PNJ ${id} một`, sym), step(`${id}2`, 21, `PNJ ${id} hai`, sym)] });
  const file = (threads: unknown[]) => ({ at: "2026-12-23T07:00:00.000Z", lang: "vi", threads });
  await store.setJSON("threads:vn", file([thread("t1", ["PNJ.VN"]), { id: "one", steps: [step("one", 20, "PNJ chỉ một bước", ["PNJ.VN"])] }, { id: "fpt", steps: [step("f1", 12, "FPT ký hợp đồng", ["FPT.VN"]), step("f2", 20, "FPT mở văn phòng", ["FPT.VN"])] }]));
  await store.setJSON("threads:world", file([thread("t1", ["PNJ.VN"])]));
  P.clearStockPage();
  const longer = await used(() => P.stockNews(pnj, "vi", now));
  assert.deepEqual(longer.v.long.map((t) => t.steps.map((s) => s.title)), [["PNJ t1 một", "PNJ t1 hai"]], "told once, and one step is no story over days");
  assert.ok(longer.n <= 2, `one more read at most, was ${longer.n}`);
  const again = await used(async () => [await P.stockNews(pnj, "vi", now), await P.stockNews(await who("NVDA"), "vi", now)]);
  assert.ok(again.n === 0 && !again.v[1].long.length && !again.v[1].noDays, `kept, and nothing read for a company without one, was ${again.n}`);
  await store.setJSON("threads:vn", file([1, 2, 3, 4, 5].map((i) => thread(`t${i}`, ["PNJ.VN"]))));
  P.clearStockPage();
  assert.equal((await P.stockNews(pnj, "vi", now)).long.length, 3);

  /* ---- a crawler over symbols */
  asked.length = 0;
  const walk = await used(async () => {
    for (const s of ["NVDA", "AAPL", "MSFT", "TSLA", "KO", "PNJ.VN", "A01.VN", "A02.VN"]) {
      const w = await who(s);
      await P.stockNews(w, "vi", now);
      await P.stockCalls(s, "vi", now);
    }
  });
  assert.ok(walk.n <= 1, `eight pages on one reading, was ${walk.n}`);
  assert.deepEqual(asked.filter((u) => /yahoo|nasdaq|finnhub|dnse|entrade|vietcap|eastmoney|sec\.gov|stock_prices|foreigns/.test(u)), [], "the page itself asks no price source");
  const page = readFileSync("src/app/stock/[symbol]/page.tsx", "utf8");
  assert.doesNotMatch(page, /stock\/facts|lib\/quote"|getChart|currentQuotes/, "nor may it start to");

  /* ---- the route */
  const { GET } = await import("../../src/app/api/stock/route");
  const get = (s: string) => GET(new Request(`http://x.test/api/stock?symbol=${encodeURIComponent(s)}`));
  assert.equal((await get("ZZZ.VN")).status, 404);
  assert.equal((await get("<script>")).status, 404);
  const res = await get("PNJ.VN");
  const day = await res.json();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control") ?? "", /s-maxage/);
  assert.ok(day.missing.includes("price") && !day.price, "no price source answers: no price, and it says so");
  assert.equal(day.flow.net, -18e9);
  assert.deepEqual(day.room, { date: today, left: 129, max: 300 });
  const image = await import("../../src/app/stock/[symbol]/image/route");
  for (const s of ["%E0", "ZZZ.VN"]) assert.equal((await image.GET(new Request(`http://x.test/stock/${s}/image`), { params: Promise.resolve({ symbol: s }) })).status, 302, `${s}: the site's own picture, never an error`);
  const flc = await (await get("FLC.VN")).json();
  assert.deepEqual([flc.missing, flc.price], [[], undefined], "a company that left the exchange has no numbers to miss");

  const { finnhubNews } = await import("../../src/lib/finnhub");
  assert.deepEqual((await finnhubNews("NVDA", "2026-12-18", today))?.map((n) => [n.title, n.link]), [["Nvidia sells more", "https://example.org/n"]], "a report needs a title and an address that opens");

  /* ---- the store refuses, and every source with it */
  refusing = true;
  dead = true;
  P.clearStockPage();
  F.clearFacts();
  const down = await P.stockCalls("PNJ.VN", "en", new Date(now.getTime() + 600_000));
  assert.equal(down.down, true, "not \"our model has made no call\" when nobody could look");
  const none = await P.stockNews(await who("NVDA"), "en", new Date(now.getTime() + 600_000));
  assert.deepEqual([none.why, none.cards, none.long, none.noDays], [[], [], [], true], "it says that days are not kept, not that nothing went on");
  refusing = false;

  /* ---- words */
  const shape = (v: unknown): unknown => (v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, shape(x)])) : [...String(v).matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join());
  for (const { code } of LANGUAGES) {
    assert.deepEqual(shape(STOCK_WORDS[code]), shape(STOCK_WORDS.en), `${code}: the same words and the same blanks`);
    assert.doesNotMatch(JSON.stringify(STOCK_WORDS[code]), /—|–/, code);
  }
  assert.equal(stockPath("^GSPC", "vi"), "/stock/%5EGSPC?lang=vi");

  /* ---- a page of its own loads all the English words: it opens no part on demand, which is what brings them to the app */
  assert.match(readFileSync("src/components/prefs.tsx", "utf8"), /pageLang \? restOfEnglish\(\)/);
  for (const f of ["stock-page", "stock-compare"]) assert.match(readFileSync(`src/components/${f}.tsx`, "utf8"), /<PrefsProvider lang=/, f);

  console.log("STOCK-PAGE OK");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
