/**
 * V_58: work a slow phone did for nothing. Writers of dates and numbers are made once (src/lib/intl.ts), the next run is worked out for one
 * market and not for two weeks of all of them, and the next run is still the one the whole timetable gives.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const real = { d: Intl.DateTimeFormat, n: Intl.NumberFormat };
let dates = 0;
let numbers = 0;
let asked = 0;
class Dates extends real.d {
  constructor(l?: Intl.LocalesArgument, o?: Intl.DateTimeFormatOptions) {
    super(l, o);
    dates++;
  }
  formatToParts(at?: number | Date) {
    asked++;
    return super.formatToParts(at);
  }
}
class Numbers extends real.n {
  constructor(l?: Intl.LocalesArgument, o?: Intl.NumberFormatOptions) {
    super(l, o);
    numbers++;
  }
}
Object.assign(Intl, { DateTimeFormat: Dates, NumberFormat: Numbers });

async function main() {
  const { dateFmt, numFmt, listFmt, nameFmt, relFmt } = await import("../../src/lib/intl");

  // One writer for one question, and never one question's writer for another.
  const utc = { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false } as const;
  const noon = Date.parse("2026-12-29T12:00:00Z");
  assert.equal(dateFmt("en-GB", utc), dateFmt("en-GB", { ...utc }));
  assert.equal(dates, 1);
  assert.equal(dateFmt("en-GB", utc).format(noon), "12:00");
  assert.equal(dateFmt("en-GB", { ...utc, timeZone: "Asia/Ho_Chi_Minh" }).format(noon), "19:00");
  assert.equal(numFmt("de", { minimumFractionDigits: 2 }).format(1658.1), "1.658,10");
  assert.equal(numFmt("en", { minimumFractionDigits: 2 }).format(1658.1), "1,658.10");
  assert.equal(numFmt("en", { minimumFractionDigits: 3 }).format(1658.1), "1,658.100");
  assert.equal(numFmt("en"), numFmt("en"));
  assert.equal(relFmt("en", { numeric: "auto" }).format(-1, "day"), "yesterday");
  assert.equal(listFmt("en", { type: "conjunction" }).format(["a", "b"]), "a and b");
  assert.equal(nameFmt(["en"], { type: "region" }).of("VN"), "Vietnam");
  assert.equal(nameFmt(["en"], { type: "language" }).of("vi"), "Vietnamese");
  // The device's own zone can change while the page is open.
  assert.notEqual(dateFmt("en", { hour: "2-digit" }), dateFmt("en", { hour: "2-digit" }));
  // An unknown zone throws each time, and a flood of zones does not grow the store without end.
  for (let i = 0; i < 2; i++) assert.throws(() => dateFmt("en", { timeZone: "Mars/Base" }), RangeError);
  for (let i = 0; i < 1000; i++) numFmt("en", { minimumIntegerDigits: 1 + (i % 21), maximumFractionDigits: i % 50 });
  assert.equal(numFmt("de", { minimumFractionDigits: 2 }).format(1658.1), "1.658,10");

  // The general rule: nobody makes one outside. markets.ts and dates.ts keep their own few, one for each zone (they run thousands of times).
  const OWN = ["lib/intl.ts", "lib/markets.ts", "lib/dates.ts"];
  const src = join(__dirname, "../../src");
  const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
  assert.ok(files.length > 200, "the source files are found");
  const MAKES = /new Intl\.(DateTimeFormat|NumberFormat|RelativeTimeFormat|ListFormat|DisplayNames)\b|\.toLocale(Date|Time)?String\(/;
  assert.deepEqual(files.filter((f) => !OWN.includes(f) && MAKES.test(readFileSync(join(src, f), "utf8"))), []);
  assert.deepEqual(OWN.filter((f) => !MAKES.test(readFileSync(join(src, f), "utf8"))), [], "the exceptions are still needed");

  // The next run is the first one the whole timetable has after now: every five hours and a bit for a year (holidays, half days, summer time).
  const { nextBriefingRun, nextPredictionRuns, occurrences, isPred, predParts } = await import("../../src/lib/timetable");
  const { MARKET_TZ } = await import("../../src/lib/markets");
  const DAY = 86_400_000;
  const markets = Object.keys(MARKET_TZ) as (keyof typeof MARKET_TZ)[];
  assert.ok(markets.length >= 9);
  let compared = 0;
  for (let from = Date.parse("2026-01-01T00:07:00Z"); from < Date.parse("2027-01-10T00:00:00Z"); from += 10 * DAY) {
    const all = occurrences(from, from + 26 * DAY);
    for (let now = from; now < from + 10 * DAY; now += 5 * 3600_000 + 7 * 60_000) {
      const later = all.filter((o) => o.start > now && o.start <= now + 15 * DAY);
      for (const m of markets) {
        const want = later.flatMap((o) => o.slot.items.filter(isPred).map(predParts).filter((p) => p.market === m).map((p) => ({ at: o.start, phase: p.phase, tz: MARKET_TZ[m] })));
        assert.ok(want.length >= 3, `${m} has runs`);
        assert.deepEqual(nextPredictionRuns(m, now, 3), want.slice(0, 3), `${m} ${new Date(now).toISOString()}`);
        compared++;
      }
      for (const s of ["world", "us", "vn", "interests"] as const) assert.equal(nextBriefingRun(s, now), later.find((o) => o.slot.items.includes(s === "interests" ? "interests:all" : s))!.start);
    }
  }
  assert.ok(compared > 10_000);

  // And it is cheap: the World tab asks this for six markets each minute. It was 525 looks at the clock for one answer.
  asked = 0;
  for (const m of markets) nextPredictionRuns(m, noon, 1);
  assert.ok(asked > 0, "the clock is asked through formatToParts");
  assert.ok(asked <= 30 * markets.length, `${asked} looks at the clock for ${markets.length} markets`);

  // A price written on the page: no new writer after the first.
  const { fmtPrice } = await import("../../src/components/primitives");
  assert.equal(fmtPrice(1734.93), "1,734.93");
  assert.equal(fmtPrice(53800), "53,800");
  assert.equal(fmtPrice(1.08512, 4), "1.0851");
  const before = numbers;
  for (let i = 0; i < 200; i++) fmtPrice(1734.93 + i, 2), fmtPrice(53800 + i);
  assert.ok(numbers - before <= 1, `${numbers - before} new writers for 400 prices`);
  console.log("intl-once OK");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
