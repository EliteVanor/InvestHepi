/** V_33: calendar events as an .ics file a phone accepts, at the right instant in every zone. */
import assert from "node:assert/strict";
import { eventStart, fold, icsFile } from "../../src/lib/ics";
import type { CalendarEvent } from "../../src/lib/types";
import { installClock, simEnv } from "../redis-sim";

const ev = (o: Partial<CalendarEvent>) => ({ date: "2026-12-24", title: "GDP", kind: "macro", importance: 3, ...o }) as CalendarEvent;
const iso = (o: Partial<CalendarEvent>) => eventStart(ev(o))?.toISOString() ?? null;
assert.equal(iso({ time: "08:30 ET" }), "2026-12-24T13:30:00.000Z", "winter: New York is UTC-5");
assert.equal(iso({ date: "2026-07-01", time: "08:30 ET" }), "2026-07-01T12:30:00.000Z", "summer: UTC-4");
assert.equal(iso({ time: "14:45 ICT" }), "2026-12-24T07:45:00.000Z", "Hanoi is UTC+7 all year");
for (const time of [undefined, "before open", "after close", "8.30", "08:30 PT"]) assert.equal(iso({ time }), null, `${time}: only the day is known`);

const o = { title: (e: CalendarEvent) => e.title, when: (e: CalendarEvent) => e.time ?? "", url: "https://x.test", now: new Date("2026-12-21T12:00:00Z") };
const f = icsFile([ev({ time: "08:30 ET" }), ev({ title: "Quyết định lãi suất; Fed, tháng 12 và một tiêu đề rất dài để phải xuống dòng ở giữa câu này", time: "before open", ticker: "FPT.VN" }), ev({ date: "2026-12-31", title: "Expiry" })], o);
const lines = f.split("\r\n");
assert.ok(!f.replace(/\r\n/g, "").includes("\n"), "every line ends in CRLF");
for (const l of lines) assert.ok(new TextEncoder().encode(l).length <= 75, `too long: ${l}`);
assert.equal(lines[0], "BEGIN:VCALENDAR");
assert.equal(lines.at(-2), "END:VCALENDAR");
assert.equal(lines.filter((l) => l === "BEGIN:VEVENT").length, 3);
assert.ok(f.includes("DTSTART:20261224T133000Z\r\nDTEND:20261224T140000Z"));
assert.ok(f.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"), "an all-day event ends the next day, also over a new year");
const whole = f.replace(/\r\n /g, "");
assert.ok(whole.includes("Quyết định lãi suất\\; Fed\\, tháng 12"), "commas and semicolons are escaped, letters survive folding");
const uids = [...whole.matchAll(/UID:(.*)\r/g)].map((m) => m[1]);
assert.equal(new Set(uids).size, 3);
assert.deepEqual(uids, [...icsFile([ev({ time: "08:30 ET" })], o).matchAll(/UID:(.*)\r/g)].map((m) => m[1]).concat(uids.slice(1)), "the same event keeps its id");
assert.equal(fold("a".repeat(200)).replace(/\r\n /g, ""), "a".repeat(200));
assert.ok(!icsFile([ev({ title: "x\r\nBEGIN:VEVENT" })], o).includes("\r\nBEGIN:VEVENT\r\nBEGIN"), "a title can't add lines");

(async () => {
  // The route: the tab's own events, one event by its date and title, in the reader's language.
  installClock("2026-12-14T03:00:00Z");
  simEnv();
  process.env.APP_PASSWORD = "pw";
  const { GET } = await import("../../src/app/api/calendar/ics/route");
  const { getCalendar } = await import("../../src/lib/calendar");
  const { SECTION_GROUPS } = await import("../../src/lib/config");
  const get = (q: string, pw = "pw") => GET(new Request(`http://localhost/api/calendar/ics?${q}`, { headers: { "x-app-password": pw } }));
  const { events } = await getCalendar(SECTION_GROUPS.vn);
  assert.ok(events.length > 0, "the VN30 futures expiry of Dec 17 needs no source");
  const all = await get("section=vn&lang=vi");
  assert.equal(all.status, 200);
  assert.match(all.headers.get("content-type")!, /^text\/calendar/);
  assert.equal((await all.text()).match(/BEGIN:VEVENT/g)?.length, events.length);
  const e = events[0];
  const one = await get(new URLSearchParams({ section: "vn", lang: "vi", date: e.date, title: e.title }).toString());
  assert.equal((await one.text()).match(/BEGIN:VEVENT/g)?.length, events.filter((x) => x.date === e.date && x.title === e.title).length);
  assert.equal((await get(`section=vn&date=${e.date}&title=nope`)).status, 404);
  assert.equal((await get("section=vn", "wrong")).status, 401, "a password-protected app keeps its calendar");
  console.log("CALENDAR FILE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
