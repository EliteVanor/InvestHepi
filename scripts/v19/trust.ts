/**
 * V_26 trust and the end of the list (round 2 research, "Now 1" and "Next 2"): readers can report a
 * wrong fact or a bad translation on a story card; reports are checked, limited per address and per
 * day, kept 30 days and shown only to the owner in Status; the list ends with "You're caught up" and
 * the time of the next update from the one timetable.
 */
import assert from "node:assert/strict";
import { fakeFetch, installClock, simEnv } from "../redis-sim";

installClock("2026-12-20T09:00:00Z");
simEnv();
globalThis.fetch = fakeFetch as typeof fetch;

(async () => {
  const R = await import("../../src/lib/reports");
  const { nextBriefingRun } = await import("../../src/lib/timetable");
  const route = await import("../../src/app/api/report/route");
  const status = await import("../../src/app/api/status/route");
  const now = new Date("2026-12-20T09:00:00Z");

  /* the check: only a known section, a story id and a known kind; text is trimmed and capped */
  assert.equal(R.parseReport(null, now), null);
  assert.equal(R.parseReport({ section: "world", storyId: "s1", kind: "spam" }, now), null, "unknown kind");
  assert.equal(R.parseReport({ section: "crypto", storyId: "s1", kind: "fact" }, now), null, "unknown section");
  assert.equal(R.parseReport({ section: "world", storyId: "", kind: "fact" }, now), null, "no story");
  const r = R.parseReport({ section: "vn", storyId: "s1", title: " Giá vàng\u0000 tăng ", kind: "translation", note: "x".repeat(900), lang: "vi" }, now)!;
  assert.equal(r.title, "Giá vàng tăng", "control characters and extra spaces removed");
  assert.equal(r.note!.length, 300, "notes capped at 300 characters");
  assert.equal(R.parseReport({ section: "us", storyId: "s2", kind: "other", note: "   " }, now)!.note, undefined, "an empty note is left out");

  /* the route: saves, then 5 per address a day */
  const post = (body: unknown, ip = "203.0.113.7") =>
    route.POST(new Request("http://localhost/api/report", { method: "POST", headers: { "x-real-ip": ip, "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  const good = { section: "world", storyId: "abc", title: "Oil jumps", kind: "fact", note: "The % is wrong", lang: "en" };
  assert.equal((await post({ ...good, kind: "nope" })).status, 400, "a bad report is refused");
  for (let i = 0; i < R.REPORT_IP_DAILY_LIMIT; i++) assert.equal((await post(good)).status, 200, `report ${i + 1} saved`);
  const over = await post(good);
  assert.equal(over.status, 429, "the 6th from one address in a day is refused (a malformed report is refused before it counts)");
  assert.ok(Number(over.headers.get("Retry-After")) > 0);
  assert.equal((await post({ ...good, title: "Gold slips" }, "198.51.100.9")).status, 200, "another address still can");

  /* the owner sees them in Status, newest first; the list holds what the reader saw */
  const sj = (await (await status.GET(new Request("http://localhost/api/status"))).json()) as { reports?: { title: string; kind: string; note?: string }[] };
  assert.equal(sj.reports?.length, R.REPORT_IP_DAILY_LIMIT + 1, "every saved report is listed");
  assert.equal(sj.reports![0].title, "Gold slips", "newest first");
  assert.equal(sj.reports![1].note, "The % is wrong");

  /* the app-wide daily cap */
  const date = "2026-12-20";
  const store = await import("../../src/lib/store");
  await store.setJSON(`reports:${date}`, Array.from({ length: R.REPORTS_DAILY_MAX }, () => r));
  assert.equal((await post(good, "192.0.2.1")).status, 429, "a full day refuses more");
  assert.equal((await R.recentReports(7, now)).length, R.REPORTS_DAILY_MAX, "reports are read back in one go");

  /* "next update about ..." comes from the timetable: World runs at 01:15, 08:10, 12:30 and 21:20 UTC */
  assert.equal(new Date(nextBriefingRun("world", now.getTime())!).toISOString(), "2026-12-20T12:30:00.000Z");
  assert.equal(new Date(nextBriefingRun("us", Date.parse("2026-12-20T21:30:00Z"))!).toISOString(), "2026-12-21T02:15:00.000Z", "across midnight");
  assert.equal(new Date(nextBriefingRun("vn", Date.parse("2026-12-20T04:35:00Z"))!).toISOString(), "2026-12-20T08:10:00.000Z", "a slot starting now is not 'next'");
  assert.equal(new Date(nextBriefingRun("interests", Date.parse("2026-12-20T09:00:00Z"))!).toISOString(), "2026-12-20T12:30:00.000Z", "My Interests skips the admin-only 10:30 slot");

  console.log("TRUST OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
