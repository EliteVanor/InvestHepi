/**
 * V_65: three things the live site showed on Jan 1 2027, when the database came back after two weeks: calls that had ended days before stood
 * under "This week" with only "Made Thu", the yen was the one currency without the mark of an old price (it rested with Tokyo's shares), and a
 * briefing written in Vietnamese was announced as English.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pinClock } from "../clock";

pinClock("2027-01-01T02:23:00Z"); // Friday 09:23 in Hanoi, New Year's Day

(async () => {
  const { callsOf, ended } = await import("../../src/lib/predictions-view");
  const { dayClockIn, weekdayTells } = await import("../../src/lib/zones");
  const { isStale } = await import("../../src/lib/quote-view");
  const { calendarKey, lastFinishedSession } = await import("../../src/lib/markets");
  const { exchangeTz } = await import("../../src/lib/symbols");
  const { LANGUAGES } = await import("../../src/lib/languages");

  /* ---- a weekday alone is only written for a day that it can tell */
  const HN = "Asia/Ho_Chi_Minh";
  const say = (at: string, date = false) => dayClockIn(at, HN, "en-US", date || !weekdayTells(at));
  assert.equal(say("2027-01-04T00:45:00Z"), "Mon 07:45", "in three days: the weekday is enough");
  assert.equal(say("2026-12-28T00:45:00Z"), "Mon 07:45", "four days ago");
  assert.equal(say("2026-12-17T00:46:00Z"), "Thu, Dec 17 07:46", "two weeks ago: not \"Thu\", which reads as yesterday");
  assert.equal(say("2027-01-08T02:00:00Z"), "Fri, Jan 8 09:00", "in a week: not \"Fri\", which is today");
  assert.equal(say("2027-01-04T00:45:00Z", true), "Mon, Jan 4 07:45");
  assert.equal(readFileSync("src/components/prefs.tsx", "utf8").match(/o\.date \|\| !weekdayTells\(at\)/g)?.length, 2, "both writers of times ask");

  /* ---- a run is over after its last day, on its market's clock */
  const run = (date: string, endDate?: string) => ({ phase: "pre" as const, at: `${date}T00:46:00Z`, provider: "x", date, endDate, items: [{ ticker: `${date}${endDate ? ":w" : ""}` }] as never });
  const set = (tz: string, daily?: string, weekly?: [string, string]) => ({ scope: "x", section: "vn" as const, market: "vn" as const, tz, daily: daily ? run(daily) : undefined, weekly: weekly ? run(...weekly) : undefined });
  assert.equal(ended(run("2026-12-17", "2026-12-23"), "2026-12-23"), false, "its last day still counts");
  assert.equal(ended(run("2026-12-17", "2026-12-23"), "2026-12-24"), true);
  assert.equal(ended(run("2026-12-31"), "2027-01-01"), true);

  /* ---- what emails, Ask AI, catch-up and the stock sheet call "Today" and "This week" */
  const NY = "America/New_York";
  const now = (sets: Parameters<typeof callsOf>[0], at: string) => callsOf(sets, Date.parse(at)).map((o) => o.ticker);
  const jan1 = "2027-01-01T02:23:00Z";
  assert.deepEqual(now([set(HN, "2026-12-17", ["2026-12-17", "2026-12-23"])], jan1), [], "what was live on Jan 1");
  assert.deepEqual(now([set(HN, "2026-12-17", ["2026-12-17", "2026-12-23"])], "2027-01-04T00:00:00Z"), [], "nor in Monday's 07:00 email, before the new run");
  assert.deepEqual(now([set(NY, "2026-12-28", ["2026-12-28", "2027-01-04"])], jan1), ["2026-12-28:w"], "a weekly call that still runs stays");
  assert.deepEqual(now([set(HN, "2026-12-15", ["2026-12-15", "2026-12-21"])], "2026-12-16T00:00:00Z"), ["2026-12-15", "2026-12-15:w"], "a normal morning: yesterday's calls until today's are made");
  assert.deepEqual(now([set(HN, "2026-12-18")], "2026-12-20T05:00:00Z"), ["2026-12-18"], "over a weekend Friday's stay");
  assert.deepEqual(now([set(HN, "2026-12-18")], "2026-12-21T00:00:00Z"), ["2026-12-18"], "until Monday's are made");
  assert.deepEqual(now([set(HN, "2026-12-18")], "2026-12-21T17:30:00Z"), [], "and are gone when Monday passed without any");
  assert.deepEqual(now([set(HN, "2026-12-31")], "2027-01-04T00:00:00Z"), ["2026-12-31"], "over a holiday too");

  /* ---- the card dates both ends of a weekly run, and marks an ended one like an old daily one */
  const card = readFileSync("src/components/predictions.tsx", "utf8");
  assert.ok(card.includes("const old = ended(run, today);"), "one rule for both kinds");
  assert.ok(card.includes("const dated = weekly || old;"), "a week's two ends can be the same weekday: Dec 28 and Jan 4");
  assert.equal(card.match(/date: dated \}/g)?.length, 2, "made on and graded on");

  /* ---- every currency rests on the same days */
  const FX = ["JPY=X", "EURUSD=X", "GBPUSD=X", "CNY=X", "KRW=X", "INR=X", "VND=X"];
  const old = (symbol: string, session: string, at: string) => isStale({ symbol, intraday: false, session, asOf: Date.parse(`${session}T22:00:00Z`) / 1000 }, Date.parse(at));
  for (const s of FX) {
    assert.equal(calendarKey(s), NY, s);
    assert.equal(lastFinishedSession(s, Date.parse(jan1)), "2026-12-31", s);
    assert.equal(old(s, "2026-12-30", jan1), true, `${s}: Dec 30 is old on Jan 1, also where the shares rested on Dec 31`);
    assert.equal(old(s, "2026-12-31", jan1), false, s);
    // Nov 3 2026 is a holiday in Tokyo only.
    assert.equal(old(s, "2026-11-02", "2026-11-04T03:00:00Z"), true, `${s} on a Tokyo holiday`);
  }
  assert.equal(exchangeTz("^N225"), "Asia/Tokyo");
  assert.equal(exchangeTz("7203.T"), "Asia/Tokyo");
  assert.equal(old("^N225", "2026-12-30", jan1), false, "Tokyo's shares did rest on Dec 31");

  /* ---- a failed translation names the language that is on the page */
  for (const { code } of LANGUAGES) {
    const text = readFileSync(`src/lib/i18n/${code}.ts`, "utf8").match(/"brief\.translateFailed": "(.*)",/)?.[1] ?? "";
    assert.ok(text.includes("{lang}"), `${code}: ${text}`);
    assert.ok(!/English|tiếng Anh|inglés|anglais|Englisch|英[语語文]|영어/i.test(text), `${code} names no language itself: ${text}`);
  }
  assert.match(readFileSync("src/components/sections/briefing.tsx", "utf8"), /translateFailed \? "brief\.translateFailed" : "brief\.langMismatch", \{ lang: langInfo\(digest\.language!\)\.native \}/);
  console.log("DATES THAT TELL OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
