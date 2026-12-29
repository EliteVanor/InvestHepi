/**
 * V_56: the briefing without AI, sum by sum. It is what readers see when every model refuses, and nothing checked its counting: which theme leads, one
 * event per lead headline, how sure it says it is, the mood, and which movers it names.
 */
import assert from "node:assert/strict";
import { analyzeWithRules } from "../../src/lib/llm/rules";
import type { Interest, NewsItem, Quote } from "../../src/lib/types";

const news = (...titles: string[]) => titles.map((title, i) => ({ id: `n${i}`, title, link: "", source: "s", publishedAt: "" }) as unknown as NewsItem);
const q = (symbol: string, changePct: number) => ({ symbol, price: 100, prevClose: 100, changePct, history: [] }) as unknown as Quote;
const tech: Interest = { id: "t", name: "Big tech", query: "big tech", tickers: ["QQQ", "NVDA", "AAPL", "MSFT", "AMD"] };
const street: Interest = { id: "s", name: "Wall Street", query: "S&P 500", tickers: ["SPY"] };

/* ---- themes: the most headlines first, one event for one lead headline */
const list = news(
  "Fed cuts rates and new tariffs hit imports", // two themes, both led by this headline
  "Stocks drift in quiet trade",
  "White House raises tariffs on steel",
  "Beijing vows retaliation",
  "Chip curbs widen",
  "Trade war fears grow",
);
const a = analyzeWithRules(list, [tech, street], []);
assert.deepEqual(a.events.map((e) => [e.title, e.sourceIds, e.importance]), [
  ["Fed cuts rates and new tariffs hit imports", [0, 2, 3, 5], 5],
  ["Chip curbs widen", [4], 2],
], "tariffs (4 headlines) lead; the rate cut has the same lead headline and gets no second card; the quiet headline is in no theme");
assert.match(a.headline, /dominant theme is tariffs escalation/);
assert.deepEqual(a.events[0].impacts.map((i) => [i.interest, i.direction, i.magnitude, i.confidence]), [["Big tech", "down", "moderate", 52], ["Wall Street", "down", "moderate", 52]], "40 and 3 for each headline");
assert.deepEqual(a.events[1].impacts.map((i) => [i.interest, i.direction, i.magnitude, i.confidence]), [["Big tech", "down", "small", 43], ["Wall Street", "flat", "small", 43]]);
assert.equal(analyzeWithRules(news(...Array(9).fill("Trade war widens")), [street], []).events[0].impacts[0].confidence, 55, "never surer than 55");
assert.deepEqual(a.summary, list.slice(0, 5).map((n) => n.title));

/* ---- a trade war or a price war is no war: a price cut at a car maker was told with the lesson of an invasion */
const theme = (t: string) => analyzeWithRules(news(t), [street], []).events.length;
for (const t of ["Tesla starts a price war in China", "Bidding war for a steel maker", "Currency war fears"]) assert.equal(theme(t), 0, t);
assert.equal(analyzeWithRules(news("Trade war widens"), [street], []).headline, "Rule-based read: dominant theme is tariffs escalation.");
for (const t of ["War in the Gulf", "The war widens"]) assert.equal(theme(t), 1, t);

/* ---- the mood: up and down headlines are weighed against each other, and one headline decides nothing */
const mood = (...t: string[]) => analyzeWithRules(news(...t), [street], []).mood;
const [cut, war] = [(n: string) => `Fed cuts rates ${n}`, (n: string) => `Missile strike ${n}`];
assert.equal(mood(cut("a"), cut("b"), cut("c"), war("a")), "risk-on", "3 up, 1 down");
assert.equal(mood(cut("a"), cut("b"), war("a")), "mixed", "2 up, 1 down: one headline apart");
assert.equal(mood(cut("a"), war("a"), war("b"), war("c")), "risk-off");
assert.equal(mood("Quiet day"), "mixed");
assert.match(analyzeWithRules(news("Quiet day"), [street], []).headline, /No strong/);

/* ---- movers: the three largest of the reader's own, 1% or more, with a headline only if it names them */
const movers = (...quotes: Quote[]) => analyzeWithRules(news("Nvidia slides after report", "Oil steady"), [tech], quotes).movers.map((m) => [m.ticker, m.changePct, /^Headline: Nvidia/.test(m.why)]);
assert.deepEqual(movers(q("AAPL", 1.2), q("NVDA", -4), q("MSFT", 2), q("AMD", 1.5), q("TSLA", 9)), [["NVDA", -4, true], ["MSFT", 2, false], ["AMD", 1.5, false]]);
assert.deepEqual(movers(q("AAPL", 1), q("MSFT", -0.99)), [["AAPL", 1, false]]);
console.log("RULES BRIEFING OK");
