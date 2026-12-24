/** V_43: a chart in words, as a table and as tones; and no chart of the app without words. */
import assert from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ownNumber, chartLabel, chartWords, HIGH_HZ, LOW_HZ, stepOf, tableAt, tones, type ChartSeries } from "../../src/lib/chart-words";
import { makeT } from "../../src/lib/i18n";
import { LANGUAGES } from "../../src/lib/languages";

const line = (v: number[], o: Partial<ChartSeries> = {}): ChartSeries => ({ step: "day", percent: true, points: v.map((n, i) => ({ when: `day ${i + 1}`, value: n, text: String(n) })), ...o });
const en = makeT("en");
const say = (s: ChartSeries) => chartWords(en, "en", s);

// In the order things happened, from the values alone.
assert.deepEqual(say(line([100, 120, 90, 110])), ["Starts at 100 (day 1).", "Highest: 120 (day 2).", "Lowest: 90 (day 3).", "Ends at 110 (day 4), 10.0% higher than at the start.", "Biggest move in one day: -25.0% (day 3)."]);
assert.deepEqual(say(line([100, 80, 130, 100])).slice(1, 4), ["Lowest: 80 (day 2).", "Highest: 130 (day 3).", "Ends at 100 (day 4), about the same as at the start."]);
// An end that is also the highest or the lowest is said once.
assert.deepEqual(say(line([100, 110, 121])), ["Starts at 100 (day 1).", "Ends at 121 (day 3), 21.0% higher than at the start.", "The end is the highest point.", "The start is the lowest point.", "Biggest move in one day: +10.0% (day 2)."]);
// A flat line has no highest point, and one point is no line.
assert.deepEqual(say(line([5, 5, 5])), ["Starts at 5 (day 1).", "Ends at 5 (day 3), about the same as at the start."]);
assert.deepEqual(say(line([5])), []);
// Money that flowed and percentages: never "x% higher". Bars say how often they were above zero.
const flow = say(line([-5, 20, -30, 10], { percent: false, bars: true }));
assert.ok(!flow.join(" ").includes("%") && flow.at(-1) === "Above zero on 2 of 4 days.", flow.join(" "));
assert.ok(flow.includes("Ends at 10 (day 4), higher than at the start."));
// A negative start cannot be a base for percent.
assert.ok(!say(line([-5, 5, 6])).some((x) => /higher than/.test(x) && x.includes("%")));

for (const { code: lang } of LANGUAGES) {
  const all = [line([100, 120, 90, 110]), line([1, 2, 3], { step: "month" }), line([3, 2, 1], { step: "point" }), line([-5, 20, -30], { percent: false, bars: true }), line([5, 5])].flatMap((s) => chartWords(makeT(lang), lang, s));
  for (const x of all) assert.ok(!/[{}]|cw\.|NaN|undefined|\.\./.test(x), `${lang}: ${x}`);
  if (lang !== "en") assert.ok(!all.some((x) => /Starts|Highest|Biggest/.test(x)), `${lang} is still English`);
}
assert.equal(chartLabel(en, "en", "VN-Index, 5D", [line([1, 2])]).startsWith("VN-Index, 5D. Starts at 1 (day 1)."), true);
assert.ok(chartLabel(en, "en", "Two", [line([1, 2], { name: "A" }), line([2, 1], { name: "B" })]).includes("B: Starts at 2"));

// The table: all rows, or 40 with the first, the last, the highest and the lowest.
assert.equal(tableAt([line([1, 2, 3])]).length, 3);
const long = Array.from({ length: 900 }, (_, i) => (i === 313 ? 999 : i === 517 ? -999 : i));
const at = tableAt([line(long)]);
assert.ok(at.length <= 40 && at.length > 35 && [0, 899, 313, 517].every((i) => at.includes(i)));
assert.deepEqual(at, [...at].sort((a, b) => a - b));

// The tones: higher value, higher tone; a line of one value is one tone; a long line is not cut.
const hz = tones(line([1, 3, 2]));
assert.ok(hz[0] === LOW_HZ && Math.abs(hz[1] - HIGH_HZ) < 1e-9 && hz[2] > LOW_HZ && hz[2] < HIGH_HZ);
assert.equal(new Set(tones(line([4, 4, 4]))).size, 1);
const many = tones(line(Array.from({ length: 5000 }, (_, i) => i)));
assert.ok(many.length <= 250 && many[0] === LOW_HZ && Math.abs(many.at(-1)! - HIGH_HZ) < 1e-6 && many.every((f) => Number.isFinite(f)));
assert.ok(Math.abs(tones(line([1, 10, 100], { log: true }))[1] - 440) < 1e-6, "equal times are equal steps of the tone");

const days = (n: number[]) => stepOf(n.map((d) => d * 86_400));
assert.deepEqual([days([0, 1, 2, 5, 6]), days([0, 31, 59, 90]), days([0, 0.01, 0.02, 0.8]), days([0, 7, 14])], ["day", "month", "point", "point"]);

// No chart without words: every picture of a line in a component is either decoration beside its own numbers, or goes through chartLabel.
const root = join(__dirname, "../../src/components");
const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx"));
let charts = 0;
for (const f of files) {
  const s = readFileSync(join(root, f), "utf8");
  if (/createChart\(|<svg viewBox=\{`0 0 \$\{W\}/.test(s)) {
    charts++;
    assert.ok(s.includes("chartLabel("), `${f} draws a chart and never says it in words (lib/chart-words.ts)`);
    if (f !== "small-chart.tsx") assert.ok(s.includes("<ChartMore"), `${f} has a large chart without "In words", "As a table" and the tones`);
  }
  for (const tag of s.match(/<svg\b[^>]*>/g) ?? []) assert.ok(/aria-hidden="true"|role="img"|\{\.\.\.(?:base\()?p\)?\}|width=\{width\}|viewBox="0 0 64 64"/.test(tag) || /aria-hidden/.test(s.slice(Math.max(0, s.indexOf(tag) - 200), s.indexOf(tag))), `${f}: a picture that is neither decoration nor named: ${tag.slice(0, 90)}`);
}
assert.ok(charts >= 5, `only ${charts} charts found: the check above looks for the wrong thing`);

// One way to write numbers in a sentence: "1.658,13 ... 3,1%", never "1,658.13 ... 3,1%".
assert.deepEqual((["vi", "en", "de", "fr"] as const).map((l) => ownNumber(l, 1658.13, "1,658.13").replace(/\s/g, " ")), ["1.658,13", "1,658.13", "1.658,13", "1 658,13"]);
assert.equal(ownNumber("vi", 13700, "13,700"), "13.700");
console.log("CHART WORDS OK");
