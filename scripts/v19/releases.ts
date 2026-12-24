/** V_42: the official release days, typed in: well-formed, on days their market trades, at the right instant, and never silent when a list ends. */
import assert from "node:assert/strict";
import { calNotes, calTitle, calWhen } from "../../src/components/calendar-labels";
import { buildCalendar, officialEvents } from "../../src/lib/calendar";
import { makeT } from "../../src/lib/i18n";
import { eventStart } from "../../src/lib/ics";
import { LANGUAGES, type LangCode } from "../../src/lib/languages";
import { isTradingDay, localNow } from "../../src/lib/markets";
import { CLOCKS, listsEnding, RELEASE_IDS, RELEASES, releasesBetween } from "../../src/lib/releases";

for (const id of RELEASE_IDS) {
  const r = RELEASES[id];
  assert.deepEqual([...r.dates].sort(), [...r.dates], `${id}: in order`);
  assert.equal(new Set(r.dates).size, r.dates.length, `${id}: no day twice`);
  assert.ok(r.dates.at(-1)! <= r.known, `${id}: known up to its last day at least`);
  assert.match(r.src, /^https:\/\//);
  assert.ok(Object.values(CLOCKS).includes(r.tz), `${id}: its clock has a name`);
  for (const d of r.dates) {
    assert.match(d, /^202[67]-\d{2}-\d{2}$/);
    // The bureau does publish on Good Friday (Apr 3 2026 did); every other day is a trading day.
    if (!isTradingDay(d, r.tz)) assert.ok(new Date(`${d}T12:00:00Z`).getUTCDay() % 6, `${id} ${d}: a weekend`);
    if (["jobs"].includes(id)) assert.equal(new Date(`${d}T12:00:00Z`).getUTCDay(), 5, `${d}: jobs reports come on a Friday`);
    if (id === "ecb") assert.equal(new Date(`${d}T12:00:00Z`).getUTCDay(), 4, `${d}: the ECB decides on a Thursday`);
  }
}

// One moment, on every clock: summer and winter.
const at = (id: string, date: string) => releasesBetween(date, date).find((r) => r.id === id)!.at!.toISOString();
assert.equal(at("cpi", "2027-01-13"), "2027-01-13T13:30:00.000Z");
assert.equal(at("cpi", "2027-07-14"), "2027-07-14T12:30:00.000Z", "New York's summer time");
assert.equal(at("cpi", "2027-04-13"), "2027-04-13T12:30:00.000Z");
assert.equal(at("ecb", "2027-03-18"), "2027-03-18T13:15:00.000Z");
assert.equal(at("ecb", "2027-04-29"), "2027-04-29T12:15:00.000Z", "Frankfurt's summer time");
assert.equal(at("boe", "2027-06-17"), "2027-06-17T11:00:00.000Z");
assert.equal(releasesBetween("2027-01-22", "2027-01-22")[0].at, null, "the Bank of Japan names no hour, and we do not make one up");

// The calendar: US days for everybody, another bank only where its market is followed.
const jan = officialEvents("2027-01-04", "2027-02-04").events;
assert.deepEqual([...new Set(jan.map((e) => e.title))].sort(), ["CPI inflation", "FOMC rate decision", "JOLTS job openings", "Jobs report (nonfarm payrolls)", "PCE inflation", "PPI inflation", "US GDP"]);
const world = officialEvents("2027-01-04", "2027-02-04", ["^GDAXI", "^FTSE", "^N225"]).events.map((e) => `${e.date} ${e.time ?? "-"} ${e.title}`);
for (const line of ["2027-01-22 - Bank of Japan rate decision", "2027-02-04 14:15 Frankfurt ECB rate decision", "2027-02-04 12:00 London Bank of England rate decision"]) assert.ok(world.includes(line), line);
assert.ok(!world.some((l) => /Korea/.test(l)));
assert.equal(eventStart(officialEvents("2027-02-04", "2027-02-04", ["^GDAXI"]).events.find((e) => /ECB/.test(e.title))!)!.toISOString(), "2027-02-04T13:15:00.000Z", "a calendar file gets the instant");

for (const l of LANGUAGES) {
  const t = makeT(l.code as LangCode);
  for (const e of officialEvents("2027-01-01", "2027-12-31", ["^GDAXI", "^FTSE", "^N225", "^KS11"]).events) {
    const said = calTitle(t, e);
    if (l.code !== "en") assert.notEqual(said, e.title, `${l.code}: ${e.title}`);
    assert.ok(!said.startsWith("cal."), said);
  }
}
const ja = makeT("ja");
assert.equal(calWhen(ja, "14:15 Frankfurt"), `14:15 ${ja("tz.frankfurt")}`);
assert.equal(calWhen(ja, "08:30 ET"), "08:30 ET");

// A list that has run out is said, not hidden.
assert.deepEqual(listsEnding("2027-01-31"), []);
assert.deepEqual(listsEnding("2027-03-10"), ["jolts"]);
assert.ok(listsEnding("2027-04-20").includes("ppi"));
(async () => {
  const asked: string[] = [];
  globalThis.fetch = (async (u: string | URL | Request) => {
    asked.push(String(u instanceof Request ? u.url : u));
    throw new TypeError("no network");
  }) as typeof fetch;
  const c = await buildCalendar([], new Date("2026-12-24T03:00:00Z"));
  assert.deepEqual(c.events.map((e) => `${e.date} ${e.title}`), ["2027-01-05 JOLTS job openings", "2027-01-08 Jobs report (nonfarm payrolls)", "2027-01-13 CPI inflation"], "the days need no source");
  assert.deepEqual([asked, c.notes], [[], []], "the bureau refuses servers: not asked any more");
  assert.deepEqual(calNotes(ja, (await buildCalendar([], new Date("2027-02-20T03:00:00Z"))).notes), [ja("cal.noteMacro")]);
  console.log("RELEASES OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
