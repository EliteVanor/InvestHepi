/**
 * V_42: the days of the big releases and rate decisions, typed in from the yearly schedules that the agencies and central banks
 * publish: the one place they live. Pure and browser-safe, so the day line works without a network.
 *
 * How they were collected (Dec 23 2026): none of these sites can be opened from the build sandbox, and the Bureau of Labor
 * Statistics refuses servers altogether (403, also in production), so each date comes from search results that quote the page
 * named in `src`. A date that two of its pages gave differently is not here, and `known` ends before it: nothing is guessed. The
 * page says so in one line when a list has run out. Once a year (and when an agency moves a date): add the next ones, then `known`.
 */
import { HANOI, NY } from "./dates";
import { zonedToUtc } from "./markets";
import type { HomeId } from "./home-id";

export const RELEASE_IDS = ["fed", "cpi", "jobs", "gdp", "pce", "ppi", "jolts", "ecb", "boj", "boe", "bok"] as const;
export type ReleaseId = (typeof RELEASE_IDS)[number];

export interface Release {
  /** Its title in the calendar (labels.ts reads it back into the reader's language). */
  title: string;
  /** Whose market it belongs to. */
  where: "us" | "eu" | "jp" | "gb" | "kr";
  tz: string;
  /** "HH:MM" on that clock. Missing: the bank names no hour. */
  at?: string;
  importance: 2 | 3;
  /** The list has every date up to this day. */
  known: string;
  src: string;
  /** `src` is a paper that quotes the notice, not the bank itself: the page names it. */
  paper?: true;
  dates: readonly string[];
}

export const RELEASES: Record<ReleaseId, Release> = {
  /**
   * The second day of each meeting. The Fed's revised 2027 schedule of Nov 12 2026 moved the last meeting from Dec 7-8 to Nov 16-17
   * (https://www.federalreserve.gov/newsevents/pressreleases/monetary20261112a.htm); Oct 26-27 is about strategy only, with no
   * decision. Each date is tentative until the meeting before it confirms it.
   */
  fed: {
    title: "FOMC rate decision", where: "us", tz: NY, at: "14:00", importance: 3, known: "2027-12-31",
    src: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
    dates: ["2026-01-28", "2026-03-18", "2026-04-29", "2026-06-17", "2026-07-29", "2026-09-16", "2026-10-28", "2026-12-09", "2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"],
  },
  cpi: {
    title: "CPI inflation", where: "us", tz: NY, at: "08:30", importance: 3, known: "2027-12-31",
    src: "https://www.bls.gov/schedule/news_release/cpi.htm",
    dates: ["2027-01-13", "2027-02-11", "2027-03-10", "2027-04-13", "2027-05-12", "2027-06-10", "2027-07-14", "2027-08-11", "2027-09-14", "2027-10-14", "2027-11-10", "2027-12-10"],
  },
  // The report of December 2027 was cut off in what could be read.
  jobs: {
    title: "Jobs report (nonfarm payrolls)", where: "us", tz: NY, at: "08:30", importance: 3, known: "2027-11-30",
    src: "https://www.bls.gov/schedule/2027/home.htm",
    dates: ["2027-01-08", "2027-02-05", "2027-03-05", "2027-04-02", "2027-05-07", "2027-06-04", "2027-07-02", "2027-08-06", "2027-09-03", "2027-10-08", "2027-11-05"],
  },
  gdp: {
    title: "US GDP", where: "us", tz: NY, at: "08:30", importance: 2, known: "2027-12-31",
    src: "https://www.bea.gov/news/schedule/next-year",
    dates: ["2027-01-28", "2027-03-31", "2027-04-29", "2027-05-27", "2027-06-25", "2027-07-29", "2027-08-25", "2027-09-30", "2027-10-28", "2027-11-24", "2027-12-22"],
  },
  pce: {
    title: "PCE inflation", where: "us", tz: NY, at: "08:30", importance: 2, known: "2027-12-31",
    src: "https://www.bea.gov/news/schedule/next-year",
    dates: ["2027-01-28", "2027-02-25", "2027-03-31", "2027-04-29", "2027-05-27", "2027-06-25", "2027-07-29", "2027-08-25", "2027-09-30", "2027-10-28", "2027-11-24", "2027-12-22"],
  },
  // From April on the bureau's own two pages differ (Apr 14 and Apr 16).
  ppi: {
    title: "PPI inflation", where: "us", tz: NY, at: "08:30", importance: 2, known: "2027-03-31",
    src: "https://www.bls.gov/schedule/news_release/ppi.htm",
    dates: ["2027-01-14", "2027-02-12", "2027-03-12"],
  },
  jolts: {
    title: "JOLTS job openings", where: "us", tz: NY, at: "10:00", importance: 2, known: "2027-02-28",
    src: "https://www.bls.gov/schedule/news_release/jolts.htm",
    dates: ["2027-01-05", "2027-02-02"],
  },
  ecb: {
    title: "ECB rate decision", where: "eu", tz: "Europe/Berlin", at: "14:15", importance: 3, known: "2027-12-31",
    src: "https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html",
    dates: ["2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22", "2027-09-09", "2027-10-28", "2027-12-16"],
  },
  // The second day. The bank answers when the meeting ends, mostly around midday, and names no hour.
  boj: {
    title: "Bank of Japan rate decision", where: "jp", tz: "Asia/Tokyo", importance: 3, known: "2027-12-31",
    src: "https://www.boj.or.jp/en/mopo/mpmsche_minu/m_ref/mref260731a.pdf",
    dates: ["2027-01-22", "2027-03-18", "2027-04-28", "2027-06-11", "2027-07-22", "2027-09-22", "2027-10-29", "2027-12-17"],
  },
  boe: {
    title: "Bank of England rate decision", where: "gb", tz: "Europe/London", at: "12:00", importance: 3, known: "2027-12-31",
    src: "https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates",
    dates: ["2027-02-04", "2027-03-18", "2027-04-29", "2027-06-17", "2027-07-29", "2027-09-16", "2027-11-04", "2027-12-16"],
  },
  // As Korean papers quote the bank's notice of Oct 29 2026. They differ on April (9 or 22) and October (15 or 28).
  bok: {
    title: "Bank of Korea rate decision", where: "kr", tz: "Asia/Seoul", importance: 3, known: "2027-03-31",
    src: "https://www.sedaily.com/article/20107758", paper: true,
    dates: ["2027-01-14", "2027-02-25"],
  },
};

/** Which home markets a release matters to most: its own (the ECB decides for three of them). */
export const RELEASE_MARKETS: Record<Release["where"], readonly HomeId[]> = { us: ["us"], eu: ["de", "fr", "es"], jp: ["jp"], gb: ["gb"], kr: ["kr"] };

export interface ReleaseDay {
  id: ReleaseId;
  date: string;
  /** Null: no hour is given. */
  at: Date | null;
}
const mins = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
/** The releases between two dates (each on its own calendar), earliest first. */
export function releasesBetween(from: string, to: string): ReleaseDay[] {
  return RELEASE_IDS.flatMap((id) => {
    const r = RELEASES[id];
    return r.dates.filter((d) => d >= from && d <= to).map((date) => ({ id, date, at: r.at ? zonedToUtc(date, mins(r.at), r.tz) : null }));
  }).sort((a, b) => a.date.localeCompare(b.date) || (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
}
/** Lists that end before `to`: the page must not read silence as "nothing on". */
export const listsEnding = (to: string): ReleaseId[] => RELEASE_IDS.filter((id) => RELEASES[id].known < to);

/** The clock's name in a calendar line ("08:30 ET"): ics.ts turns it back into an instant. */
export const CLOCKS: Record<string, string> = { ET: NY, ICT: HANOI, Frankfurt: "Europe/Berlin", London: "Europe/London", Tokyo: "Asia/Tokyo", Seoul: "Asia/Seoul" };
export const clockName = (tz: string) => Object.keys(CLOCKS).find((k) => CLOCKS[k] === tz) ?? "ET";
