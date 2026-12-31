/**
 * V_57: Dec 30 2026 to Jan 5 2027, every five minutes, on every exchange. The table is written by hand in UTC from the exchanges' notices, not
 * from the code. It holds the days on which most rules bend at once: closed on Dec 31 (Tokyo, Seoul, Frankfurt), half days (Hong Kong, London,
 * Paris, Madrid), an exchange that trades on Jan 1 (Mumbai), a late opening (Seoul on Jan 4) and a night without futures.
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2027-01-02T09:00:00Z");
const asked: string[] = [];
let thisYear = "";
const treasury = (rows: string[]) => ['Date,"3 Mo","10 Yr"', ...rows].join("\n");
globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input instanceof Request ? input.url : input);
  const year = url.match(/daily-treasury-rates\.csv\/(\d{4})\//)?.[1];
  if (!year) return new Response("not mocked", { status: 404 });
  asked.push(year);
  if (year === "2026") return new Response(treasury(["12/31/2026,3.61,4.10", "12/30/2026,3.60,4.08", "12/29/2026,3.60,4.05"]));
  return thisYear ? new Response(thisYear) : new Response("none yet", { status: 404 });
}) as typeof fetch;

/** Open and close in UTC; "" is a closed day. */
const DAYS = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-04", "2027-01-05"];
type Hours = [string, string] | "";
const same = (h: Hours, not: Partial<Record<number, Hours>>) => DAYS.map((_, i) => not[i] ?? h);
const TABLE: Record<string, { sym: string; hours: Hours[]; lunch?: [string, string] }> = {
  vn: { sym: "^VNINDEX.VN", hours: same(["02:00", "07:45"], { 2: "" }), lunch: ["04:30", "06:00"] },
  us: { sym: "^GSPC", hours: same(["14:30", "21:00"], { 2: "" }) },
  jp: { sym: "^N225", hours: same(["00:00", "06:30"], { 1: "", 2: "" }), lunch: ["02:30", "03:30"] },
  kr: { sym: "^KS11", hours: same(["00:00", "06:30"], { 1: "", 2: "", 3: ["01:00", "06:30"] }) },
  cn: { sym: "000001.SS", hours: same(["01:30", "07:00"], { 2: "" }), lunch: ["03:30", "05:00"] },
  hk: { sym: "^HSI", hours: same(["01:30", "08:00"], { 1: ["01:30", "04:00"], 2: "" }), lunch: ["04:00", "05:00"] },
  de: { sym: "^GDAXI", hours: same(["08:00", "16:30"], { 1: "", 2: "" }) },
  fr: { sym: "^FCHI", hours: same(["08:00", "16:30"], { 1: ["08:00", "13:05"], 2: "" }) },
  es: { sym: "^IBEX", hours: same(["08:00", "16:30"], { 1: ["08:00", "13:00"], 2: "" }) },
  gb: { sym: "^FTSE", hours: same(["08:00", "16:30"], { 1: ["08:00", "12:30"], 2: "" }) },
  in: { sym: "^NSEI", hours: same(["03:45", "10:00"], {}) },
};
const MIN = 60_000;
const at = (day: string, hm: string) => Date.parse(`${day}T${hm}:00Z`);
const START = at("2026-12-30", "00:00"), END = at("2027-01-06", "00:00");

(async () => {
  const { sessionState, liveHours, isStale } = await import("../../src/lib/quote-view");
  const { dailyTarget, lastFinishedSession, calendarKey, preDeadline } = await import("../../src/lib/markets");
  const { homeClock } = await import("../../src/lib/home-lines");
  const { HOME_IDS } = await import("../../src/lib/home-id");
  const { dayLine } = await import("../../src/lib/today/line");
  const { marketPhase, vnMarketPhase } = await import("../../src/lib/llm/prompt");
  const { marketClock, vnMarketClock } = await import("../../src/lib/marketTime");
  const { isProvisional } = await import("../../src/lib/holidays");
  assert.deepEqual(Object.keys(TABLE).sort(), [...HOME_IDS].sort(), "every market of the app is in the table");

  /* ---- each exchange, every five minutes */
  for (const id of HOME_IDS) {
    const { sym, hours, lunch } = TABLE[id];
    const spans = hours.flatMap((h, i) => (h ? [{ day: DAYS[i], open: at(DAYS[i], h[0]), close: at(DAYS[i], h[1]) }] : []));
    assert.ok(spans.length >= 3);
    let checks = 0;
    for (let t = START; t < END; t += 5 * MIN) {
      const s = spans.find((x) => t >= x.open && t < x.close);
      const rest = !!s && !!lunch && t >= at(s.day, lunch[0]) && t < at(s.day, lunch[1]);
      const say = `${id} ${new Date(t).toISOString()}`;
      const state = sessionState(sym, t);
      assert.equal(state === "open" || state === "break" ? state : "", s ? (rest ? "break" : "open") : "", say);
      assert.equal(liveHours(sym, t), !!s && !rest, `${say}: asked every minute`);
      const next = spans.find((x) => t < x.close);
      if (next) {
        const target = dailyTarget(t, sym);
        assert.deepEqual([target.date, target.opened], [next.day, t >= next.open], `${say}: the session a call belongs to`);
        const clock = homeClock(id, t);
        assert.equal(clock.at.getTime(), rest ? at(s!.day, lunch![1]) : s ? s.close : next.open, `${say}: the next change on the card`);
        checks++;
      }
      const over = spans.filter((x) => t >= x.close + 15 * MIN).at(-1);
      if (over) assert.equal(lastFinishedSession(sym, t), over.day, `${say}: the last finished session`);
    }
    assert.ok(checks > 1200, `${id}: ${checks} moments`);
    // "Today": the openings and closings of the next 24 hours are the ones of the table.
    for (let t = START; t < END - 24 * 60 * MIN; t += 60 * MIN) {
      const want = spans.flatMap((x) => [["open", x.open], ["close", x.close]] as const).filter(([, a]) => a > t && a <= t + 24 * 60 * MIN);
      const got = dayLine({ now: new Date(t), zone: "UTC", markets: [id] }).next.filter((m) => m.kind === "open" || m.kind === "close");
      assert.deepEqual(got.map((m) => [m.kind, m.at!.getTime()]), want.map((x) => [...x]), `${id} ${new Date(t).toISOString()}: the day's line`);
    }
  }
  // Seoul's first hour of the year: nothing is stale and a call still starts from the last close.
  const seoul = { symbol: "^KS11", intraday: true, asOf: at("2026-12-30", "06:30") / 1000, session: "2026-12-30" };
  assert.deepEqual(["00:30", "01:15", "01:16"].map((m) => isStale(seoul, at("2027-01-04", m))), [false, false, true]);

  /* ---- futures and currencies: the evening belongs to the next day */
  const LIVE: [string, string, boolean][] = [
    ["GC=F", "2026-12-30T23:00", true], ["GC=F", "2026-12-31T21:59", true], ["GC=F", "2026-12-31T23:00", false], ["GC=F", "2027-01-01T15:00", false],
    ["GC=F", "2027-01-01T23:30", false], ["GC=F", "2027-01-03T22:59", false], ["GC=F", "2027-01-03T23:00", true], ["GC=F", "2027-01-04T22:30", false],
    ["EURUSD=X", "2026-12-31T21:59", true], ["EURUSD=X", "2026-12-31T22:00", false], ["EURUSD=X", "2027-01-01T15:00", false], ["EURUSD=X", "2027-01-03T22:00", true],
    ["BTC-USD", "2027-01-01T00:00", true],
    // A holiday in midweek: Jan 1 2026 was a Thursday, and that evening traded again.
    ["GC=F", "2026-01-01T15:00", false], ["GC=F", "2026-01-01T23:00", true], ["EURUSD=X", "2026-01-01T22:00", true],
  ];
  for (const [sym, t, want] of LIVE) assert.equal(liveHours(sym, Date.parse(`${t}:00Z`)), want, `${sym} at ${t}`);

  /* ---- what the model is told about the clock: the next session by its day, never "tomorrow" */
  const US: [string, string][] = [
    ["2026-12-30T22:00", "after the close (next session Thursday 2026-12-31)"], ["2026-12-31T20:30", "regular session in progress"],
    ["2026-12-31T21:30", "after the close (next session Monday 2027-01-04)"], ["2027-01-01T15:00", "market holiday, US exchanges closed (next session Monday 2027-01-04)"],
    ["2027-01-02T15:00", "weekend, market closed (next session Monday 2027-01-04)"], ["2027-01-15T22:00", "after the close (next session Tuesday 2027-01-19)"],
  ];
  for (const [t, want] of US) assert.equal(marketPhase(new Date(`${t}:00Z`)), want, t);
  const VN: [string, string][] = [
    ["2026-12-31T08:00", "after the HOSE close (next session Monday 2027-01-04)"], ["2027-01-01T03:00", "market holiday, HOSE closed (next session Monday 2027-01-04)"],
    ["2027-01-04T01:59", "before the HOSE open (9:00 ICT)"], ["2027-01-04T02:00", "HOSE morning session in progress"], ["2027-01-04T04:30", "HOSE lunch break (reopens 13:00 ICT)"],
    ["2027-01-04T07:44", "HOSE afternoon session in progress"], ["2027-01-04T07:45", "after the HOSE close (next session Tuesday 2027-01-05)"],
    ["2027-02-03T09:00", "after the HOSE close (next session Thursday 2027-02-11)"], ["2027-02-07T03:00", "weekend, HOSE closed (next session Thursday 2027-02-11)"],
  ];
  for (const [t, want] of VN) assert.equal(vnMarketPhase(new Date(`${t}:00Z`)), want, t);
  const to = (now: string, open: string) => (Date.parse(`${open}:00Z`) - Date.parse(`${now}:00Z`)) / 1000;
  assert.equal(marketClock(new Date("2026-12-31T21:30:00Z")).secs, to("2026-12-31T21:30", "2027-01-04T14:30"), "the countdown in New York");
  assert.equal(vnMarketClock(new Date("2026-12-31T08:00:00Z")).secs, to("2026-12-31T08:00", "2027-01-04T02:00"), "and in Hanoi");

  /* ---- the schedule: which prediction runs happen, and none for a market that is closed */
  const { occurrences } = await import("../../src/lib/timetable");
  const runs = new Map<string, string[]>();
  for (const o of occurrences(START, END)) for (const i of o.slot.items) if (/^p:(us|vn|jp|cn|eu|oil):/.test(i)) runs.set(o.date, [...(runs.get(o.date) ?? []), i.slice(2)]);
  const ALL = ["cn:mid", "cn:pre", "eu:mid", "eu:pre", "jp:mid", "jp:pre", "oil:mid", "oil:pre", "us:mid", "us:pre", "vn:mid", "vn:pre"];
  const NYE = ALL.filter((x) => !["cn:mid", "eu:mid", "jp:mid", "jp:pre"].includes(x)); // half days are too short for a mid-day call
  assert.deepEqual([...runs].filter(([d]) => d >= "2026-12-31" && d <= "2027-01-05").map(([d, l]) => [d, l.sort()]), [["2026-12-31", NYE], ["2027-01-04", ALL], ["2027-01-05", ALL]]);
  assert.equal(preDeadline("eu", at("2026-12-31", "13:00")).toISOString(), "2027-01-04T08:00:00.000Z", "after both close: London's first opening of the year");

  /* ---- the 07:00 emails: what is new starts at the email before, over a weekend, a holiday and Tet */
  const { mailBefore, mailDue } = await import("../../src/lib/morning-mail");
  const HANOI = "Asia/Ho_Chi_Minh", NY = "America/New_York";
  const before = (d: string, zone: string, hz: string | null) => mailBefore(d, zone, hz).toISOString().slice(0, 16);
  assert.deepEqual(
    [before("2026-12-31", HANOI, HANOI), before("2027-01-04", HANOI, null), before("2027-01-04", HANOI, HANOI), before("2027-02-11", HANOI, HANOI), before("2027-01-04", NY, NY), before("2027-01-04", "Pacific/Auckland", NY)],
    ["2026-12-30T00:00", "2027-01-01T00:00", "2026-12-31T00:00", "2027-02-03T00:00", "2026-12-31T12:00", "2026-12-30T18:00"],
  );
  assert.equal(mailDue("Pacific/Auckland", undefined, new Date("2027-01-03T18:00:00Z")), "2027-01-04", "Monday 07:00 in Auckland is still Sunday in UTC");

  /* ---- long view: the year with one day in it, and the finished one */
  const { runningYear } = await import("../../src/lib/long/math");
  const rows = (d: string) => [["2025-12-31", 1], [d, 2]] as [string, number][];
  assert.deepEqual(
    [runningYear(rows("2026-12-29"), "2026-12-30"), runningYear(rows("2026-12-31"), "2026-12-31"), runningYear(rows("2026-12-31"), "2027-01-01"), runningYear(rows("2026-12-30"), "2027-01-02"), runningYear(rows("2027-01-04"), "2027-01-05"), runningYear(rows("2026-11-01"), "2027-01-05")],
    ["2026", "2026", "", "", "2027", "2026"],
    "Dec 28 to 31 are not the end of a year that is still running",
  );

  /* ---- Treasury's file of the new year does not exist or is empty on the first days */
  const { worldDaily } = await import("../../src/lib/worldmarket");
  const days = async () => (await worldDaily(["^TNX"], 45)).get("^TNX")?.map((b) => b.c);
  assert.deepEqual(await days(), [4.05, 4.08, 4.1], "last year's closes stand");
  assert.deepEqual([...new Set(asked)].sort(), ["2026", "2027"]);

  /* ---- a week over two years, in eight languages; days typed without a year */
  const { weekTitle } = await import("../../src/lib/week/view");
  const { LANGUAGES } = await import("../../src/lib/languages");
  assert.equal(LANGUAGES.length, 8);
  for (const { code } of LANGUAGES) assert.match(weekTitle("2026-12-28", code), /2026.*2027/, code);
  const { daysTyped } = await import("../../src/lib/find/days");
  for (const today of ["2026-12-30", "2027-01-01", "2027-01-05"]) {
    assert.equal(daysTyped("Dec 30", "en", today)[0], "2026-12-30");
    assert.equal(daysTyped("5/1", "vi", today)[0], "2027-01-05");
    assert.equal(daysTyped("1월 5일", "ko", today)[0], "2027-01-05");
  }

  /* ---- the day and week pages name the days that are not whole */
  const { shutOn } = await import("../../src/lib/planned");
  const { plannedDays } = await import("../../src/lib/week/read");
  const ids = (l: { id: string; at?: string }[]) => l.map((x) => `${x.id}${x.at ? ` ${x.at}` : ""}`);
  const eve = shutOn("2026-12-31"), first = shutOn("2027-01-04");
  assert.deepEqual([ids(eve.shut), ids(eve.early), ids(eve.late)], [["jp", "kr", "de"], ["hk 12:00", "fr 14:05", "es 14:00", "gb 12:30"], []]);
  assert.deepEqual([ids(shutOn("2027-01-01").shut).length, ids(first.shut), ids(first.early), ids(first.late)], [10, [], [], ["kr 10:00"]]);
  assert.deepEqual(plannedDays("2027-01-04", "2027-01-10").map((d) => d.date), ["2027-01-04", "2027-01-05", "2027-01-08"], "a late opening is enough to name a day");

  /* ---- dates the exchanges have confirmed since (Dec 2026): no "expected" beside them */
  const sure: [string, string][] = [["Asia/Shanghai", "2027-02-05"], ["Asia/Shanghai", "2027-10-07"], ["Asia/Kolkata", "2027-03-10"], ["Europe/Berlin", "2027-01-01"], ["Asia/Hong_Kong", "2026-12-31"], ["Europe/London", "2026-12-31"]];
  for (const [tz, d] of sure) assert.equal(isProvisional(tz, d), false, `${tz} ${d}`);
  assert.ok(isProvisional("Europe/Paris", "2026-12-31") && isProvisional("Asia/Seoul", "2027-02-08"), "a time or a date we have not seen from the exchange stays expected");
  assert.equal(calendarKey("^KS11"), "Asia/Seoul");
  console.log("TURN OF YEAR OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
