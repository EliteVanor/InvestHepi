/**
 * V_56: what is made of a sloppy reply, for predictions and for story cards, and the whole text a prediction is asked with. The text is compared line
 * by line: a sign, a label or a warning that is lost there changes the calls and no other test sees it.
 */
import assert from "node:assert/strict";
import { buildPredictUser, parsePrediction, predictOutputTokens, type PredictInput } from "../../src/lib/llm/predict";
import { currencyOf } from "../../src/lib/quote-view";
import { summarize } from "../../src/lib/portfolioMath";
import { fitStories, untraceableNumbers, parseExplain } from "../../src/lib/stories/explain";
import { placeCites, readMarks } from "../../src/lib/stories/cite";
import type { Story } from "../../src/lib/stories/cluster";
import type { Quote } from "../../src/lib/types";

/* ---- calls */
const one = (o: object) => parsePrediction({ calls: [{ interest: "x", ticker: "spy", horizon: "today", direction: "up", confidence: 60, action: "buy", ...o }] }).calls[0];
assert.deepEqual(one({}), { interest: "x", ticker: "SPY", horizon: "today", direction: "up", confidence: 60, action: "BUY", action_trigger: "", rationale: "", risks: "" });
assert.deepEqual([null, undefined, "", "high", "62", "62%", 0, "about 55.5 %"].map((confidence) => one({ confidence }).confidence), [50, 50, 50, 50, 62, 62, 0, 55.5], "no number is a coin flip, not 0%");
assert.deepEqual(["Up", "upward", "bullish", "DOWN", "bearish", "sideways", null].map((direction) => one({ direction }).direction), ["up", "up", "up", "down", "down", "flat", "flat"]);
assert.deepEqual(["This Week", "weekly", "today", null].map((horizon) => one({ horizon }).horizon), ["this week", "this week", "today", "today"]);
assert.equal(one({ action: "SHORT" }).action, "WAIT", "an action we do not know is none");
assert.equal(parsePrediction([{ ticker: "A" }]).calls.length, 1, "a bare list");
assert.equal(parsePrediction({ outlook: [{ ticker: "A" }] }).calls.length, 1);
for (const x of [null, {}, "text", { calls: "none" }]) assert.throws(() => parsePrediction(x), /no calls/);
assert.deepEqual([predictOutputTokens(1, "pre"), predictOutputTokens(6, "mid"), predictOutputTokens(9, "pre")], [740, 1420, 3000]);

/* ---- story cards */
const card = (o: object) => parseExplain({ stories: [{ story: 2, title: "t", what: "w", why: "y", ...o }] }).stories[0];
assert.deepEqual([card({}).story, card({ story: "s3" }).story], ["S2", "S3"]);
assert.deepEqual([null, "", "5", 9, 0, 3.6, "high"].map((importance) => card({ importance }).importance), [3, 3, 5, 5, 1, 4, 3]);
assert.deepEqual([null, "", "None", "n/a", "brexit"].map((past_id) => card({ past_id }).past_id), [null, null, null, null, "brexit"]);
assert.deepEqual([null, "  ", "CPI on Friday"].map((watch) => card({ watch }).watch), [undefined, undefined, "CPI on Friday"]);
assert.deepEqual([null, "", "null", "It was 3, not 5"].map((correction) => card({ correction }).correction), [undefined, undefined, undefined, "It was 3, not 5"]);
assert.throws(() => parseExplain({ stories: [], big_picture: [" "] }), /no usable content/);
assert.equal(parseExplain({ big_picture: ["Calm"] }).stories.length, 0);

/* ---- the number check: which years count as years, and how a figure may be written */
assert.deepEqual(untraceableNumbers("From 1990 to 2035, 7 of them", ""), []);
assert.deepEqual(untraceableNumbers("From 1989 to 2036, 17 of them", ""), ["1989", "2036", "17"]);
assert.deepEqual(untraceableNumbers("1.700 and 4,3 and 1.234,5", "1,700 people, 4.3% of 1,234.5"), []);
assert.deepEqual(untraceableNumbers("1.234.567", "1234567"), []);
assert.deepEqual(untraceableNumbers("1.70", "1700"), ["1.70"], "two digits after the mark are no thousands");

/* ---- the lowest ranked stories go first, and one is always left */
const five = Array.from({ length: 5 }, (_, i) => ({ id: `s${i}` })) as unknown as Story[];
const size = (l: Story[]) => l.length * 100;
assert.deepEqual([500, 499, 250, 200, 100, 10].map((limit) => fitStories(five, size, limit)), [5, 4, 2, 2, 1, 1]);
assert.equal(fitStories([], size, 100), 0);

/* ---- sources */
assert.deepEqual(placeCites("One. Two.", [[], []]), [{ text: "One. Two.", refs: [] }]);
assert.deepEqual(placeCites("One. Two.", [[1], [0, 1]]), [{ text: "One. ", refs: [1] }, { text: "Two.", refs: [0, 1] }]);
assert.deepEqual(placeCites("One. Two. Three.", [[1], [0]]), [{ text: "One. Two. Three.", refs: [0, 1] }]);
assert.deepEqual(readMarks("Oil rose. [a1b2c3] ", new Set(["a1b2c3"])), [{ text: "Oil rose.", ids: ["a1b2c3"] }], "a mark alone is no sentence");

/* ---- currencies */
const money: [string, string | undefined][] = [["AAPL", "USD"], ["BRK-B", "USD"], ["BTC-USD", "USD"], ["BTC-EUR", "EUR"], ["BAC-PL", "USD"], ["FPT.VN", "VND"], ["7203.T", "JPY"], ["0700.HK", "HKD"], ["005930.KS", "KRW"], ["247540.KQ", "KRW"], ["600519.SS", "CNY"], ["000001.SZ", "CNY"], ["HSBA.L", "GBX"], ["SAP.DE", "EUR"], ["MC.PA", "EUR"], ["SAN.MC", "EUR"], ["ASML.AS", "EUR"], ["TCS.NS", "INR"], ["500325.BO", "INR"], ["NESN.SW", "CHF"], ["ABC.XX", undefined], ["^GSPC", undefined], ["GC=F", undefined], ["EURUSD=X", undefined]];
assert.deepEqual(money.map(([s]) => [s, currencyOf(s)]), money);
const hold = (symbol: string) => ({ symbol, shares: 2, cost: 90 });
const paper = summarize(["AAPL", "HSBA.L", "ABC.XX", "GC=F"].map(hold), ["AAPL", "HSBA.L", "ABC.XX", "GC=F"].map((symbol) => ({ symbol, price: 100, prevClose: 99 })));
assert.deepEqual(paper.groups.map((g) => [g.currency, g.value]), [["GBX", 200], ["USD", 400], ["XXX", 200]], "pence and an unknown currency are not dollars");
for (const { currency } of paper.groups) assert.match(new Intl.NumberFormat("en", { style: "currency", currency }).format(200), /200/);

/* ---- the whole question */
const q = (symbol: string, price: number, prevClose: number, last: string, more: object = {}): Quote => ({ symbol, price, prevClose, changePct: ((price - prevClose) / prevClose) * 100, source: "yahoo", history: [["2026-11-09", price], ["2026-11-10", 98], ["2026-11-11", 98], ["2026-11-12", 98], ["2026-11-13", prevClose], [last, price]].filter(([d], i, all) => d !== all[i + 1]?.[0]), ...more }) as unknown as Quote;
const input = (more: Partial<PredictInput> = {}): PredictInput => ({
  interests: [{ id: "a", name: "US stocks", query: "", tickers: ["^GSPC", "NVDA"] }, { id: "b", name: "Oil", query: "", tickers: ["CL=F"] }],
  phase: "mid", tz: "America/New_York", vn: false,
  quotes: [q("^GSPC", 100, 100, "2026-11-16"), q("NVDA", 99, 100, "2026-11-16"), q("CL=F", 70, 69, "2026-11-13"), q("FPT.VN", 101, 100, "2026-11-16", { stale: true })],
  live: new Map([["^GSPC", { price: 101.234, chg: 1.234, at: Date.parse("2026-11-17T17:05:00Z") }], ["NVDA", { chg: -0.5, at: Date.parse("2026-11-17T17:00:00Z"), via: "SMH" }]]),
  opened: new Set(["^GSPC", "NVDA", "CL=F"]),
  macro: [], macroWanted: [], technicals: {}, calendar: [], trackRecord: "RECORD",
  news: [{ id: "1", title: "Chips rally", source: "Reuters", publishedAt: "2026-11-17T15:30:00.000Z", alsoIn: ["a", "b"] }, { id: "2", title: "Oil slips", source: "CNBC", publishedAt: "2026-11-17T14:00:00.000Z" }] as unknown as PredictInput["news"],
  today: "2026-11-17", weekEnd: "2026-11-23", now: new Date("2026-11-17T17:06:00Z"), ...more,
});
const lines = (p: PredictInput, n?: number) => buildPredictUser(p, n).split("\n");
const text = lines(input());
const block = (title: string, l = text) => l.slice(l.findIndex((x) => x.startsWith(title)) + 1).slice(0, l.slice(l.findIndex((x) => x.startsWith(title)) + 1).indexOf(""));
assert.equal(text[0], "Now: Tue, Nov 17 12:06 New York time.");
assert.equal(text[1], 'MID-DAY RUN. For each market give ONE "today" call on its benchmark (graded at the close on Tue, Nov 17, from the starting price shown). No "this week" calls.');
assert.deepEqual(block("MARKETS TO CALL"), ["- US stocks (benchmark ^GSPC; also NVDA)", "- Oil (benchmark CL=F)"]);
assert.deepEqual(block("MARKET SNAPSHOT"), [
  "^GSPC (S&P 500): 100.00 [as of 2026-11-16] (last session +0.0%, 5d +0.0%) | NOW 101.23 (+1.2% today, at 12:05); today's call starts from this point",
  "NVDA: 99.00 [as of 2026-11-16] (last session -1.0%, 5d +0.0%) | NOW (-0.5% today, from the SMH ETF's move, at 12:00); today's call starts from this point",
  "CL=F (Oil): 70.00 [as of 2026-11-13] [the 2026-11-16 session's close isn't available yet: make no call on it] (last session +1.4%, 5d n/a) | session open but no live price: make no call on it",
  "FPT.VN: 101.00 [as of 2026-11-16] [stale] [the 2026-11-17 session's close isn't available yet: make no call on it] (last session +1.0%, 5d +0.0%) | today's call starts from the previous close",
]);
assert.deepEqual(text.slice(-2), ["[0] Chips rally (Reuters, 11-17 15:30 UTC) [+2 outlets]", "[1] Oil slips (CNBC, 11-17 14:00 UTC)"]);
assert.ok(!text.some((l) => l.startsWith("POSITIONS")));
assert.deepEqual(block("YOUR TRACK RECORD"), ["RECORD"]);
const before = lines(input({ phase: "pre", positions: "NVDA 40%", news: Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, title: `T${i}`, source: "s", publishedAt: "2026-11-17T14:00:00.000Z" })) as unknown as PredictInput["news"] }));
assert.match(before[1], /^BEFORE-MARKET RUN\. .*"today" \(graded at the close on Tue, Nov 17\) .*"this week" \(graded at the close on Mon, Nov 23,/);
assert.deepEqual(block("POSITIONS", before), ["NVDA 40%"]);
assert.equal(before.at(-1)!.slice(0, 8), "[19] T19", "20 headlines");
assert.equal(lines(input({ news: [], quotes: [] })).at(-1), "(no headlines fetched)");
console.log("MODEL REPLIES OK");
