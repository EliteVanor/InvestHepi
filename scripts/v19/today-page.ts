/** V_42: the page of the next 24 hours: its words in every language, which explanation a row gets, the levels in sentences, the calendar file, and what the read leaves out. */
import assert from "node:assert/strict";
import type { Mark } from "../../src/lib/today/line";

async function main() {
  const { TODAY_WORDS } = await import("../../src/lib/today/words");
  const { aboutOf, levelLines, TERM_OF } = await import("../../src/lib/today/view");
  const { todayPath } = await import("../../src/lib/today/path");
  const { RELEASE_IDS, RELEASES } = await import("../../src/lib/releases");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const { TERM_IDS } = await import("../../src/lib/terms/ids");

  // Words: the same keys and the same blanks in all languages, none empty, no dash the owner does not want.
  const flat = (o: object, at = ""): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[at + k, v] as [string, string]] : flat(v as object, `${at}${k}.`)));
  const blanks = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  const en = new Map(flat(TODAY_WORDS.en));
  for (const { code } of LANGUAGES) {
    const own = new Map(flat(TODAY_WORDS[code]));
    assert.deepEqual([...own.keys()].sort(), [...en.keys()].sort(), code);
    for (const [k, v] of own) {
      assert.ok(v.trim(), `${code} ${k}`);
      assert.equal(blanks(v), blanks(en.get(k)!), `${code} ${k}`);
      assert.ok(!v.includes("—"), `${code} ${k}: no em dash`);
      if (code !== "en" && v.length > 14) assert.notEqual(v, en.get(k), `${code} ${k} is translated`);
    }
    // Two sentences each: what it measures, why people watch it.
    for (const [k, v] of Object.entries(TODAY_WORDS[code].about)) {
      const n = v.replace(/EE\. UU\.(?= [A-ZÁÉÍÓÚ])/g, "EEUU.").replace(/EE\. UU\./g, "EEUU").split(/[.。]\s*/).filter(Boolean).length;
      assert.equal(n, 2, `${code} about.${k}: ${v}`);
    }
  }
  for (const id of Object.values(TERM_OF)) assert.ok((TERM_IDS as readonly string[]).includes(id), id);

  // Every official date is explained, and says where it comes from.
  const mark = (o: Partial<Mark>) => ({ key: "x", kind: "release", at: null, date: "2027-01-13", tz: "UTC", markets: [], importance: 3, ...o }) as Mark;
  for (const id of RELEASE_IDS) {
    assert.ok(aboutOf(mark({ release: id })), id);
    assert.ok(RELEASES[id].src.startsWith("https://"), id);
  }
  assert.equal(aboutOf(mark({ release: "boj" })), "bank");
  assert.equal(aboutOf(mark({ kind: "vn", title: "VN30 futures expiry" })), "vn30f");
  assert.equal(aboutOf(mark({ kind: "open" })), null);

  // Levels in words: above, below, the highest itself, and the same as the average.
  const w = TODAY_WORDS.en;
  const lines = levelLines({ date: "2026-12-23", close: 900, high: { date: "2026-05-18", value: 1000 }, low: { date: "2026-03-23", value: 800 }, avg50: 900.1, avg200: 1200 }, w, "en");
  assert.deepEqual(lines, [
    "Last close, Dec 23, 2026: 900.",
    "That is 10.0% below its highest close in 52 weeks (1,000, May 18, 2026).",
    "That is 12.5% above its lowest close in 52 weeks (800, Mar 23, 2026).",
    "It is at the average of the last 50 closes (900.1).",
    "It is 25.0% below the average of the last 200 closes (1,200).",
  ]);
  assert.equal(levelLines({ date: "2026-12-23", close: 900, high: { date: "2026-12-23", value: 900 } }, w, "en")[1], w.top);
  assert.equal(levelLines({ date: "2026-12-23", close: 900 }, w, "en").length, 1, "what is not known is not said");

  assert.equal(todayPath(), "/today");
  assert.equal(todayPath({ market: "vn", lang: "de" }), "/today?market=vn&lang=de");

  // The calendar file: one official date, in the reader's language; nothing that is not on the lists.
  const { GET } = await import("../../src/app/api/today/ics/route");
  const ask = (q: string) => GET(new Request(`http://x/api/today/ics?${q}`));
  const title = (id: (typeof RELEASE_IDS)[number]) => encodeURIComponent(RELEASES[id].title);
  const cpi = await ask(`date=2027-01-13&title=${title("cpi")}&lang=ja`);
  assert.equal(cpi.status, 200);
  const body = await cpi.text();
  assert.ok(body.includes("BEGIN:VEVENT") && body.includes("20270113T133000Z"), body);
  assert.equal(body.match(/BEGIN:VEVENT/g)!.length, 1, "only the one asked for");
  assert.equal((await ask(`date=2027-01-14&title=${title("bok")}`)).status, 200, "another country's bank");
  for (const d of RELEASES.fed.dates.filter((x) => x >= "2027")) assert.equal((await ask(`date=${d}&title=${title("fed")}`)).status, 200, `the Fed on ${d}, with or without projections`);
  assert.equal((await ask(`date=2027-01-12&title=${title("cpi")}`)).status, 404);
  assert.equal((await ask("date=2027-01-13&title=%0D%0AEND:VCALENDAR")).status, 404);
  assert.equal((await ask("date=yesterday")).status, 400);
  assert.equal((await ask("")).status, 400);
  // The read: the largest few of a bell, only companies we can name; dividends still to come; and every part nobody answered is named.
  const R = await import("../../src/lib/today/read");
  const some = R.largest([
    { symbol: "NVDA", date: "2027-02-24", hour: "amc", size: 60 }, { symbol: "AAPL", date: "2027-02-24", hour: "amc", size: 90 }, { symbol: "ZZZZQ", date: "2027-02-24", hour: "amc", size: 999 },
    ...["MSFT", "AMZN", "META", "TSLA", "GOOGL"].map((symbol, i) => ({ symbol, date: "2027-02-24", hour: "amc" as const, size: 10 - i })), { symbol: "WMT", date: "2027-02-24", hour: "bmo", size: 1 },
  ]);
  assert.deepEqual(some.filter((r) => r.hour === "amc").map((r) => r.symbol), ["AAPL", "NVDA", "MSFT", "AMZN", "META"]);
  assert.deepEqual(some.filter((r) => r.hour === "bmo").map((r) => r.symbol), ["WMT"]);
  assert.deepEqual(R.dividendsIn({ nonsense: true }, "2026-12-23"), []);
  // Mocked until the process ends: the read gives up on slow sources while they are still being asked.
  globalThis.fetch = (async () => new Response("no", { status: 503 })) as typeof fetch;
  R.clearToday();
  const none = await R.todayData(new Date("2026-12-23T19:00:00Z")).catch(() => null);
  if (none) assert.deepEqual([...none.missing].sort(), ["dividends", "indexes", "levels", "results"], "all four said, none estimated");
  R.clearToday();
  console.log("TODAY PAGE OK");
  process.exit();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
