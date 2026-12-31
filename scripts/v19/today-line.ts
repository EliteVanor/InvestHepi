/** V_42: the line of the next 24 hours, with fixed clocks: a clock change, a half day, a holiday, and a reader whose date is not the market's. */
import assert from "node:assert/strict";
import { SESSIONS } from "../../src/lib/markets";
import { HOME_IDS } from "../../src/lib/home-id";
import { HOME_MARKETS } from "../../src/lib/home-markets";
import { dayLine, daysAfter, shutTime, type LineAsk, type Mark } from "../../src/lib/today/line";
import { levelsOf } from "../../src/lib/today/levels";
import { vnEvents, vnFuturesExpiry } from "../../src/lib/vn-events";
import { clockIn, dayClockIn } from "../../src/lib/zones";
import type { Row } from "../../src/lib/long/math";

const SEOUL = "Asia/Seoul";
const LA = "America/Los_Angeles";
const line = (now: string, o: Partial<LineAsk> = {}) => dayLine({ now: new Date(now), zone: "UTC", ...o });
const say = (m: Mark, zone: string) => `${m.at ? dayClockIn(m.at, zone, "en-GB") : "-"} ${m.kind} ${m.markets.join("+")}${m.off ? " off" : ""}${m.moved ? ` ${m.moved}` : ""}`;

/* A plain Wednesday evening in Seoul: what comes next, in Seoul hours. */
const korea = line("2026-12-16T10:00:00Z", { zone: SEOUL, markets: ["kr", "us"], main: ["kr", "us"] });
assert.deepEqual(korea.next.map((m) => say(m, SEOUL)), ["Wed 23:30 open us", "Thu 06:00 close us", "Thu 09:00 open kr", "Thu 15:30 close kr"]);
assert.deepEqual(korea.past.map((m) => say(m, SEOUL)), [], "Seoul closed three and a half hours ago");
assert.deepEqual([korea.open, korea.shut], [[], []]);

/* The reader's date is not the market's: Wednesday afternoon in Los Angeles is Thursday morning in Hanoi. */
const david = line("2026-12-16T22:00:00Z", { zone: LA, markets: ["vn"], main: ["vn"], vn: [...vnEvents("2026-12-16", "2026-12-20"), ...vnFuturesExpiry("2026-12-16", "2026-12-20")] });
assert.deepEqual(david.next.map((m) => say(m, LA)), ["Wed 18:00 open vn", "Wed 23:45 close vn", "Wed 23:45 vn vn"], "the futures of Thursday in Hanoi end on his Wednesday");
assert.deepEqual(david.next.map((m) => m.date), ["2026-12-17", "2026-12-17", "2026-12-17"], "the market's own day is kept beside it");

/* Dec 24: New York closes early, and Hong Kong, London and Paris too; Dec 25 most are shut. */
const eve = line("2026-12-24T05:00:00Z", { zone: SEOUL });
const off = eve.next.filter((m) => m.off).map((m) => say(m, SEOUL));
assert.ok(off.includes("Fri 03:00 close us off"), off.join(" | "));
assert.ok(off.some((x) => /close .*gb/.test(x)), off.join(" | "));
assert.deepEqual(eve.past.filter((m) => m.off).map((m) => `${say(m, SEOUL)} ${m.expected ?? ""}`), ["Thu 13:00 close hk off "], "Hong Kong's notice names its half day");
assert.deepEqual(eve.next.filter((m) => m.off && m.markets.includes("fr")).map((m) => [m.markets, m.expected]), [[["fr"], true]], "a closing time we have not read at the exchange is marked");
assert.ok(!eve.next.some((m) => m.markets.includes("de")), "Frankfurt does not trade on Dec 24");
const shut = new Map(eve.shut.map((s) => [s.market, s]));
assert.equal(shut.get("de")!.opens.toISOString(), "2026-12-28T08:00:00.000Z", "it opens on Monday");
assert.ok(!shut.has("kr"), "Seoul trades now");
const xmas = line("2026-12-25T14:00:00Z", { zone: "Asia/Ho_Chi_Minh" });
assert.deepEqual(xmas.next.filter((m) => m.kind === "open").flatMap((m) => m.markets), [], "Friday evening: nobody opens before Monday");
assert.equal(xmas.shut.length, HOME_IDS.length);
assert.equal(xmas.shut.find((s) => s.market === "us")!.opens.toISOString(), "2026-12-28T14:30:00.000Z");
assert.equal(xmas.shut.find((s) => s.market === "gb")!.opens.toISOString(), "2026-12-29T08:00:00.000Z", "Boxing Day moves to Monday in London");
const ny = line("2026-12-31T20:00:00Z", { zone: LA, markets: ["us", "vn"] });
assert.deepEqual(ny.next.map((m) => say(m, LA)), ["Thu 13:00 close us"], "Jan 1 is a holiday in both");

/* A clock change: New York moves on Mar 14 2027, Seoul does not. */
const spring = line("2027-03-15T00:00:00Z", { zone: SEOUL, markets: ["us"], main: ["us"] });
assert.deepEqual(spring.next.map((m) => say(m, SEOUL)), ["Mon 22:30 open us -60", "Tue 05:00 close us"]);
assert.deepEqual(line("2027-03-16T00:00:00Z", { zone: SEOUL, markets: ["us"] }).next[0].moved, undefined, "said once, on the first day");
assert.equal(line("2027-03-15T10:00:00Z", { zone: "America/New_York", markets: ["us"] }).next[0].moved, undefined, "a reader whose clock moved along sees no change");
assert.deepEqual(line("2027-03-14T20:00:00Z", { zone: LA, markets: ["vn"] }).next.filter((m) => m.kind === "open").map((m) => say(m, LA)), ["Sun 19:00 open vn 60"], "his clock moved, Hanoi's did not");
assert.deepEqual(line("2026-11-01T22:00:00Z", { zone: "Asia/Kolkata", markets: ["us"] }).next.map((m) => say(m, "Asia/Kolkata")).slice(0, 1), ["Mon 20:00 open us 60"]);
assert.equal(line("2026-11-02T06:00:00Z", { zone: "Australia/Perth", markets: ["us"] }).next[0].moved, 60, "over midnight or not, an hour is an hour");

/* Late openings (the first day of the year in Seoul) and their mark. */
const seoulNewYear = line("2027-01-03T20:00:00Z", { zone: SEOUL, markets: ["kr"] });
assert.equal(clockIn(seoulNewYear.next[0].at!, SEOUL), "10:00");
assert.ok(seoulNewYear.next[0].off && !seoulNewYear.next[0].moved, "late is late, not a clock change");

/* Releases: at their hour, on every filter that shows them; a bank without an hour stands apart. */
const cpi = line("2027-01-12T20:00:00Z", { zone: SEOUL, markets: ["kr"], main: ["kr"] });
assert.deepEqual(cpi.next.filter((m) => m.kind === "release").map((m) => [m.release, clockIn(m.at!, SEOUL)]), [["cpi", "22:30"]], "a big release concerns everybody");
assert.ok(!line("2027-01-14T08:00:00Z", { markets: ["kr"] }).next.some((m) => m.release === "ppi"), "a smaller one only those who follow its market");
assert.ok(line("2027-01-14T08:00:00Z", { markets: ["us"] }).next.some((m) => m.release === "ppi"));
const boj = line("2027-01-21T14:00:00Z", { zone: "Europe/Paris" });
assert.deepEqual(boj.anytime.map((m) => [m.release, m.date]), [["boj", "2027-01-22"]]);
assert.ok(!line("2027-01-22T15:30:00Z").anytime.length, "that day is over in Tokyo");
assert.deepEqual(line("2027-02-04T09:00:00Z", { markets: ["fr"] }).next.filter((m) => m.kind === "release").map((m) => [m.release, m.at!.toISOString().slice(11, 16)]), [["boe", "12:00"], ["ecb", "13:15"]]);

/* Results and dividends: at the bell they belong to; without an hour, apart. */
const firms = line("2027-01-28T10:00:00Z", {
  markets: ["us", "vn"],
  results: [
    { symbol: "MSFT", name: "Microsoft", date: "2027-01-28", hour: "amc" },
    { symbol: "MA", name: "Mastercard", date: "2027-01-28", hour: "bmo" },
    { symbol: "CAT", name: "Caterpillar", date: "2027-01-28", hour: "bmo" },
    { symbol: "XOM", name: "Exxon Mobil", date: "2027-01-28" },
    { symbol: "CVX", name: "Chevron", date: "2027-01-30" },
  ],
  dividends: [{ symbol: "FPT.VN", name: "FPT", date: "2027-01-29", kind: "cash", amount: 1000 }],
});
assert.deepEqual(firms.next.filter((m) => m.results).map((m) => [m.at!.toISOString().slice(11, 16), m.results!.map((r) => r.symbol).join()]), [["14:30", "MA,CAT"], ["21:00", "MSFT"]]);
assert.deepEqual(firms.anytime.map((m) => m.results?.map((r) => r.symbol).join()), ["XOM"]);
assert.equal(firms.next.find((m) => m.dividends)!.at!.toISOString(), "2027-01-29T02:00:00.000Z");
const big = line("2027-01-28T10:00:00Z", { big: true, main: ["vn", "us"], dividends: [{ symbol: "FPT.VN", name: "FPT", date: "2027-01-29", kind: "cash", amount: 1000 }] });
assert.deepEqual([...new Set(big.next.map((m) => m.markets.join()))].sort(), ["us", "vn"], "only the big ones: the two main markets");
assert.ok(!big.next.some((m) => m.dividends || m.release === "gdp"));

/* The same hours are one row; every row is inside the window, in order, for many instants and zones. */
assert.deepEqual(line("2026-12-16T06:00:00Z").next.filter((m) => m.kind === "open").map((m) => m.markets.join("+")), ["de+fr+es+gb", "us", "vn+jp+kr", "cn+hk"].flatMap((x) => (x === "vn+jp+kr" ? ["jp+kr", "cn+hk", "vn", "in"] : x === "cn+hk" ? [] : [x])));
for (let h = 0; h < 24 * 400; h += 7) {
  const now = new Date(Date.parse("2026-12-01T00:20:00Z") + h * 3600_000);
  const l = dayLine({ now, zone: LA });
  const all = [...l.past, ...l.next];
  all.forEach((m, i) => assert.ok(!i || all[i - 1].at! <= m.at!, `${now.toISOString()}: out of order`));
  assert.ok(l.next.every((m) => m.at! > now && +m.at! - +now <= 24 * 3600_000) && l.past.every((m) => m.at! <= now));
  assert.equal(new Set(all.map((m) => m.key)).size, all.length);
  // Every market is open now, opens within the day, or is named as shut.
  for (const id of HOME_IDS) assert.equal(Number(l.open.includes(id) || l.next.some((m) => m.kind === "open" && m.markets.includes(id))) + Number(l.shut.some((s) => s.market === id)) > 0, true, `${now.toISOString()} ${id}`);
  for (const id of HOME_IDS) {
    const s = shutTime(id, now);
    assert.ok(s.from < now && s.opens > s.from && (s.to ? s.to <= now : s.opens > now), `${now.toISOString()} ${id}`);
  }
}
assert.ok(Object.keys(SESSIONS).every((tz) => HOME_IDS.some((id) => HOME_MARKETS[id].tz === tz)));

/* While it was shut. */
const w = (id: "kr" | "us" | "vn", now: string) => Object.values(shutTime(id, new Date(now))).map((d) => d?.toISOString().slice(5, 16) ?? null);
assert.deepEqual(w("kr", "2026-12-16T22:00:00Z"), ["12-16T06:30", null, "12-17T00:00"], "before the open");
assert.deepEqual(w("kr", "2026-12-17T01:00:00Z"), ["12-16T06:30", "12-17T00:00", "12-17T00:00"], "during the session: the night before it");
assert.deepEqual(w("us", "2026-12-26T15:00:00Z"), ["12-24T18:00", null, "12-28T14:30"], "from the early close, over the holiday and the weekend");

/* The days after. */
const after = daysAfter(new Date("2026-12-23T20:00:00Z"));
assert.deepEqual(after.map((m) => `${m.date} ${m.release}`), ["2027-01-05 jolts", "2027-01-08 jobs", "2027-01-13 cpi"]);
assert.equal(daysAfter(new Date("2027-01-12T20:00:00Z"))[0].release, "ppi", "what begins within the 24 hours is on the line already");
assert.deepEqual(line("2027-01-12T20:00:00Z").anytime.map((m) => m.release), ["bok"], "nothing falls between the two lists");
for (let h = 0; h < 24 * 300; h += 5) {
  const now = new Date(Date.parse("2027-01-01T00:10:00Z") + h * 3600_000);
  const l = line(now.toISOString());
  const both = [...l.next, ...l.anytime].filter((m) => m.release).map((m) => m.key);
  const later = daysAfter(now, { days: 21, most: 99 }).map((m) => m.key);
  assert.deepEqual(both.filter((k) => later.includes(k)), [], `${now.toISOString()}: named twice`);
}

/* Levels. */
const rows = (n: number, f: (i: number) => number, end = "2026-12-22"): Row[] => {
  const out: Row[] = [];
  for (let t = Date.parse(`${end}T12:00:00Z`), i = n - 1; i >= 0; t -= 86_400_000) if (new Date(t).getUTCDay() % 6) out.unshift([new Date(t).toISOString().slice(0, 10), f(i--)]);
  return out;
};
const up = levelsOf(rows(300, (i) => 1000 + i))!;
assert.deepEqual([up.close, up.high!.value, up.high!.date], [1299, 1299, "2026-12-22"], "at its highest");
assert.equal(up.avg50, 1299 - 24.5);
assert.equal(up.avg200, 1299 - 99.5);
assert.ok(up.low!.date > "2025-12-20" && up.low!.date < "2025-12-28", "the year, not the whole series");
assert.equal(levelsOf(rows(230, (i) => 1000 + i))!.high, undefined, "eleven months are no year");
assert.equal(levelsOf(rows(120, () => 5))!.avg200, undefined);
assert.deepEqual(Object.keys(levelsOf(rows(20, () => 5))!), ["date", "close"]);
assert.equal(levelsOf([]), null);
const holes = rows(300, (i) => 1000 + i).filter((_, i) => i % 3);
assert.equal(levelsOf(holes)!.high, undefined, "a series with holes has no highest day");
console.log("TODAY LINE OK");
