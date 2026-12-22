/** V_35: "Today in the US" from recorded replies (Dec 22 2026, scripts/fixtures/us-day): rates, prices against a year earlier, a source that refuses, every sentence in every language. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { makeT, type MsgKey } from "../../src/lib/i18n";
import { enMore } from "../../src/lib/i18n/en-more";
import { LANGUAGES } from "../../src/lib/languages";
import { isTermId } from "../../src/lib/terms/ids";
import { setJSON } from "../../src/lib/store";
import { assembleUs, clearUsDay, newestMonth, parseBls, usDay, yearOnYear } from "../../src/lib/us-day";
import { usLines, usMissing, type UsDay } from "../../src/lib/us-day-lines";
import { clearWorldCache, parseTreasuryCsv, parseWorld } from "../../src/lib/worldmarket";
import type { Bar } from "../../src/lib/chart";

const raw = (f: string) => readFileSync(path.join(__dirname, "../fixtures/us-day", f), "utf8");
const cpi = JSON.parse(raw("cpi.json"));
const refused = JSON.parse(raw("refused.json"));
const NOW = new Date("2026-12-22T15:00:00Z");
const days = (b?: Bar[]) => b!.map((x) => ({ date: new Date(x.t * 1000).toISOString().slice(0, 10), value: x.c }));
const csv = parseTreasuryCsv(raw("treasury.csv"));
const parts = () => ({
  m3: days(csv.get("3 Mo")), y2: days(csv.get("2 Yr")), y10: days(csv.get("10 Yr")),
  euro: days(parseWorld(JSON.parse(raw("euro.json")), "currencies").get("EUR_USD")),
  bls: { at: 0, inflation: yearOnYear(parseBls(cpi)), jobless: { month: "2026-11", value: 4.4, before: 4.3 } },
});

/* ---------------- monthly numbers */
const prices = parseBls(cpi);
assert.equal(prices.at(-1)!.month, "2026-11");
assert.ok(prices.every((r) => /-(0[1-9]|1[0-2])$/.test(r.month)), "the yearly average is no month");
assert.equal(prices.find((r) => r.month === "2025-10"), undefined, "a month that was never collected");
assert.deepEqual(yearOnYear(prices), { month: "2026-11", value: 3.7 }, "336.040 / 324.122; October has no year-earlier month to compare with");
assert.deepEqual(yearOnYear([{ month: "2025-01", value: 100 }, { month: "2025-02", value: 100 }, { month: "2026-01", value: 102 }, { month: "2026-02", value: 99 }]), { month: "2026-02", value: -1, before: 2 });
assert.equal(yearOnYear([{ month: "2026-02", value: 99 }]), null);
assert.equal(newestMonth([]), null);
for (const bad of [refused, null, {}, "x", { Results: { series: [] } }]) assert.deepEqual(parseBls(bad), [], "over the daily limit the reply is 200 with no series");

/* ---------------- sentences */
const d = assembleUs(parts(), NOW);
assert.deepEqual(d.missing, []);
const text = (x: UsDay) => Object.fromEntries(usLines(x, makeT("en"), "en").map((l) => [l.id, [l.value, ...l.text, ...l.more].join(" ")]));
const en = text(d);
assert.match(en.save, /^4\.45% Lending to the US government for 3 months pays 4\.45% a year\. What banks pay on savings often moves with this number\. A month ago it was \d\.\d\d%\.$/);
assert.match(en.y10, /^5\.02% The US government pays 5\.02% a year to borrow for 10 years, 0\.04 percentage points more than the day before\..*Borrowing for 2 years costs less \(4\.86%\)\. That is the usual order\.$/);
assert.equal(en.inflation, "3.7% Prices were 3.7% higher in November 2026 than a year earlier.");
assert.match(en.euro, /^1\.07 for one euro One euro costs 1\.07 dollars, /);
assert.equal(en.jobless, "4.4% 4.4% of the people who want to work had no job in November 2026. The month before it was 4.3%.");
assert.match(text({ ...d, y10: { ...d.y10!, two: 5.5 } }).y10, /costs more \(5\.50%\)\. That is unusual/);
const eur = (a: number, b: number) => ({ ...d, euro: { days: [{ date: "2026-11-20", value: 1.1 }, { date: "2026-12-18", value: a }, { date: "2026-12-21", value: b }] } });
assert.match(text(eur(1.07, 1.08)).euro, /0\.9% more than the day before\. Over a month the dollar rose 1\.9% against the euro\./, "a cheaper euro is a stronger dollar");
assert.match(text(eur(1.12, 1.12)).euro, /about the same as the day before\. Over a month the dollar fell 1\.8%/);

/* ---------------- a source that is out takes only its own lines */
const ids = (x: UsDay) => usLines(x, makeT("en"), "en").map((l) => l.id);
assert.deepEqual(ids(assembleUs({ ...parts(), bls: null }, NOW)), ["save", "y10", "euro"]);
assert.equal(usMissing(assembleUs({ ...parts(), bls: null }, NOW), makeT("en"), "en"), "No number right now for: Inflation, Unemployment.");
assert.deepEqual(ids(assembleUs({ euro: parts().euro, bls: parts().bls }, NOW)), ["inflation", "euro", "jobless"]);
assert.deepEqual(ids(assembleUs({}, NOW)), []);
assert.equal(assembleUs(parts(), new Date("2027-02-01T00:00:00Z")).missing.length, 3, "daily numbers from six weeks ago are not today's");
assert.ok(assembleUs(parts(), new Date("2027-03-20T00:00:00Z")).missing.includes("inflation"));

/* ---------------- every language, every key */
const used = new Set<string>();
const flat = d.y10!.days.map((x) => ({ ...x, value: 5 }));
const variants: UsDay[] = [
  d,
  { ...d, y10: { days: flat, two: 6 }, inflation: { month: "2026-11", value: -0.2, before: 0.1 }, euro: eur(1.07, 1.08).euro },
  { ...d, y10: { days: [...flat.slice(0, -1), { ...flat.at(-1)!, value: 4.9 }] }, euro: eur(1.12, 1.12).euro },
  { ...d, y10: { days: flat.slice(-1) }, euro: eur(1.12, 1.1).euro, missing: ["save", "y10", "inflation", "jobless", "euro"] },
];
for (const { code } of LANGUAGES) {
  const t = makeT(code);
  const spy = ((k: MsgKey, v?: Record<string, string>) => (used.add(k), t(k, v))) as ReturnType<typeof makeT>;
  for (const v of variants) {
    for (const l of usLines(v, spy, code)) {
      const s = [l.label, l.value, ...l.text, ...l.more, l.day, l.chart?.title, ...(l.chart?.rows.map((r) => r.text) ?? [])].join(" ");
      assert.doesNotMatch(s, /\{|\}|\bud\.|vd\.|NaN|undefined|null|Infinity|\.\.|—/, `${code} ${l.id}: ${s}`);
      assert.ok(!l.term || isTermId(l.term));
    }
    assert.doesNotMatch(usMissing(v, spy, code), /\{|\bud\./);
  }
}
assert.deepEqual(Object.keys(enMore).filter((k) => k.startsWith("ud.") && !used.has(k) && k !== "ud.title"), []);

/* ---------------- reading: the labor bureau at most twice a day */
(async () => {
  const calls: string[] = [];
  let limit = false;
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("treasury")) return new Response(raw("treasury.csv"));
    if (url.includes("currencies")) return new Response(raw("euro.json"));
    if (limit) return new Response(raw("refused.json"));
    return new Response(raw("cpi.json")); // both series: the shape is the same
  }) as typeof fetch;
  const bls = () => calls.filter((u) => u.includes("bls.gov")).length;
  try {
    await setJSON("day:bls", null);
    clearUsDay();
    clearWorldCache();
    const [a, b] = await Promise.all([usDay(NOW), usDay(NOW)]);
    assert.equal(a, b);
    assert.deepEqual(a.missing, []);
    assert.equal(bls(), 2);
    clearUsDay(); // a new server instance
    await usDay(new Date(NOW.getTime() + 3600_000));
    assert.equal(bls(), 2, "the stored numbers serve every instance for 12 hours");
    limit = true;
    clearUsDay();
    const later = await usDay(new Date(NOW.getTime() + 13 * 3600_000));
    assert.equal(bls(), 4);
    assert.equal(later.inflation!.value, 3.7, "refused: the stored month stands");
    await usDay(new Date(NOW.getTime() + 13.5 * 3600_000));
    assert.equal(bls(), 4, "and the bureau rests for an hour");
    await usDay(new Date(NOW.getTime() + 14.2 * 3600_000));
    assert.equal(bls(), 6);
    await setJSON("day:bls", null);
    clearUsDay();
    assert.deepEqual((await usDay(NOW)).missing, ["inflation", "jobless"]);
    for (const min of [2, 10, 40]) await usDay(new Date(NOW.getTime() + min * 60_000));
    assert.equal(bls(), 8, "nothing to show and refused: still one try an hour, not one a minute");
    limit = false;
    assert.deepEqual((await usDay(new Date(NOW.getTime() + 62 * 60_000))).missing, []);
  } finally {
    globalThis.fetch = real;
    await setJSON("day:bls", null);
  }
  console.log("US DAY OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
