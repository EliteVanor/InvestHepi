import type { Follow } from "./follows";
import type { HomeChoice } from "./home-id";
import type { Reading } from "./reading";

export type SectionId = "interests" | "world" | "us" | "vn";

export const SECTION_IDS: SectionId[] = ["interests", "world", "us", "vn"];
/** The sections that are the same for every reader. */
export const SHARED_SECTIONS = ["world", "us", "vn"] as const;

/** Something the user follows, e.g. "Semiconductors". */
export interface Interest {
  id: string;
  name: string;
  /** Search phrase for news feeds, e.g. "semiconductor OR chip stocks". */
  query: string;
  /** Tickers used for prices and grading. First one is the "benchmark" used for track record. */
  tickers: string[];
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  publishedAt: string; // ISO
  summary?: string;
  /** The feed gave no date, so publishedAt is when we first saw it (kept across fetches by saveHeadlines). */
  undated?: boolean;
  /** Interest ids this item matched (only for the interests section). */
  tags?: string[];
  /** Other outlets that ran the same story (merged by dedupe). */
  alsoIn?: string[];
  /** The headline as published, when `title` holds a translation. */
  titleOrig?: string;
  /** `[symbol, name]` of the companies it names; only in a reply, never stored (stock/firms.ts). */
  firms?: [string, string][];
  /** Set from the feed (`Feed.kind`): science and culture feeds mark their items "interesting". */
  feedKind?: "interesting";
}

export interface Quote {
  symbol: string;
  price: number;
  prevClose: number;
  changePct: number;
  /** Daily closes, oldest first: [isoDate, close] */
  history: [string, number][];
  source: "yahoo" | "nasdaq" | "dnse" | "vietcap" | "vndirect" | "vndirect-world" | "stooq" | "eastmoney" | "finnhub";
  /** Filled from the last good copy because every source failed this time. */
  stale?: boolean;
  /** Priced from this US-listed ETF because the symbol's own source refused (see PROXIES). */
  proxy?: string;
  /** Live overlay only: the latest session's intraday closes (sparkline, baseline prevClose). */
  spark?: number[];
  /** Real level carried forward by this same-hours ETF's move since the last official close. */
  estimatedVia?: string;
  /** Only daily closes exist for this market: the price is the last close (see its date). */
  dailyOnly?: boolean;
  /** Exchange-local date of the session the price belongs to (live overlay). */
  session?: string;
  /** The latest close came from an intraday series because the daily source hadn't posted it yet (freshenQuotes). */
  closeVia?: string;
  /** Live overlay only: the latest pre-market or after-hours print (quote-view.ts ExtendedPrint). */
  extended?: { kind: "pre" | "after"; price: number; changePct: number; asOf: number };
}

export type Direction = "up" | "down" | "flat";
export type Action = "BUY" | "ADD" | "HOLD" | "WAIT" | "TRIM" | "SELL" | "AVOID";

export interface Impact {
  interest: string;
  direction: Direction;
  magnitude: "small" | "moderate" | "large";
  confidence: number; // 0-100
  reasoning: string;
}

export interface Analog {
  event: string;
  date: string;
  whatHappenedNext: string;
}

export interface KeyEvent {
  title: string;
  whatHappened: string;
  whyItMatters: string;
  importance: number; // 1-5
  sourceIds: number[];
  impacts: Impact[];
  analog: Analog | null;
  whatCouldGoWrong: string;
}

export interface Outlook {
  interest: string;
  ticker: string;
  direction: Direction;
  confidence: number; // 0-100
  horizon: "today" | "this week";
  action: Action;
  actionTrigger: string;
  rationale: string;
  risks: string;
  /** The model's own number when `confidence` was adjusted by the track record (track.ts calibrate). */
  aiConfidence?: number;
  /** The model's own action when it contradicted its direction and was replaced (pipeline alignAction). */
  aiAction?: Action;
  /** Graded calls at this confidence level for this section or set: how many, how many right. */
  record?: { n: number; hits: number };
  /** Predictions (v18): which run made it, when, and the session it's graded on (UTC time it can be graded). */
  phase?: "pre" | "mid";
  madeAt?: string;
  gradeDate?: string;
  gradesAt?: string;
}

export interface Analysis {
  headline: string;
  mood: "risk-on" | "risk-off" | "mixed";
  summary: string[];
  events: KeyEvent[];
  /** Calls inside briefings before v18; predictions are a separate job now (predictions.ts). Read nothing from it. */
  outlook?: Outlook[];
  watchNext: string[];
  /** sourceIds: the headlines (indexes into Digest.news) that explain the move; empty = no clear news. */
  movers: { ticker: string; changePct: number; why: string; sourceIds?: number[] }[];
  /** "If hot / in line / cool" playbook for the next major catalyst (may be empty or missing on old digests). */
  scenarios?: Scenario[];
}

export interface ScenarioCase {
  label: string;
  probability: number; // 0-100, an estimate
  reaction: string;
  action: string;
}

export interface Scenario {
  catalyst: string;
  when: string;
  cases: ScenarioCase[];
}

export interface Holding {
  symbol: string;
  shares: number;
  /** Average cost per share. */
  cost: number;
}

export interface Digest {
  /** Set on translated copies: the language it was written in, and which AI translated it. */
  translatedFrom?: string;
  translatedBy?: string;
  /** Shared sections: labeled groups for the price strip (World/US/Vietnam). */
  strip?: { key: string; symbols: string[] }[];
  section: SectionId;
  generatedAt: string;
  provider: string; // e.g. "groq:openai/gpt-oss-120b" or "rules"
  providerNote?: string;
  analysis: Analysis;
  news: NewsItem[];
  quotes: Quote[];
  /** Macro context: VIX, 10Y yield, oil, gold, dollar, bitcoin. */
  macro?: Quote[];
  /** Sector ETF moves (last session). */
  sectors?: Quote[];
  /** Moving averages, RSI, support/resistance per ticker. */
  technicals?: Record<string, import("./technicals").Technicals>;
  /** Market mood composite, 0 (fear) to 100 (greed). */
  gauge?: import("./mood").MoodGauge;
  feedErrors: string[];
  /** Language the AI prose was written in. */
  language?: string;
  /** v19b: the explained story cards, best first, and "The big picture" (3 lines). Missing on older digests and rule-based ones. */
  stories?: import("./stories/types").StoryCard[];
  bigPicture?: string[];
  /** V_50: written while the database was away (lib/spare.ts): no history, no steps of a story, no corrections. */
  noMemory?: true;
  /** V_54: what became of the cards of this run, to tell a quiet day from a check that takes too much away. */
  made?: import("./stories/types").Made;
  /** V_33: stories without AI (headlines, outlets, links): all of them on a rule-based digest, and since V_54 the ones that fill a briefing with few cards. */
  plainStories?: import("./stories/types").PlainStory[];
}

export interface DigestMeta {
  generatedAt: string;
  provider: string;
  headline: string;
  mood: Analysis["mood"];
}

export interface CalendarEvent {
  date: string; // YYYY-MM-DD (US/Eastern)
  time?: string; // e.g. "14:00 ET", "before open"
  kind: "earnings" | "macro";
  title: string;
  ticker?: string;
  importance: 1 | 2 | 3;
}

export interface Settings {
  /** Language code for AI-written briefings (en, vi, zh, ja, ko, es, fr, de). */
  briefingLanguage: string;
  /** IANA time zone the person reads times in; "auto" (or missing) = the device's. */
  timeZone?: string;
  /** The device's own zone, sent by the page, for "auto": the 07:00 emails go out at 07:00 there. */
  deviceZone?: string;
  /** Calm, quick or full (reading.ts), when the reader chose one. Calm also shortens the 07:00 emails. */
  reading?: Reading;
  /** The market the World page starts with (home-id.ts), when the reader chose one. */
  home?: HomeChoice;
  /** V_47: the stories this reader follows (follows.ts), for their other devices and the 07:00 emails. */
  follows?: Follow[];
}

/** A logged call, graded later against real prices (track.ts). */
export interface Call {
  id: string; // `${date}:${ticker}:d|m|w` (before market, mid-day, weekly)
  date: string; // exchange-local session the call starts in (YYYY-MM-DD)
  madeAt: string; // ISO
  interest: string;
  ticker: string;
  direction: Direction;
  confidence: number;
  action: Action;
  provider: string;
  baseClose?: number; // previous close at time of call
  outcomeClose?: number;
  returnPct?: number;
  correct?: boolean;
  /** Flat calls: the band (in %) the move had to stay inside, from the ticker's typical daily move. */
  band?: number;
  /** An up/down call whose move stayed inside `band`: graded, counted neither right nor wrong. */
  noResult?: boolean;
  gradedAt?: string;
  /** Which run made it (missing on calls before v18: before market). */
  phase?: "pre" | "mid";
  /** Weekly calls: the 5th weekday counting `date`, whose close grades it. */
  endDate?: string;
  /** Made during the session: the move since the previous close at that moment (%), so it's measured from there. */
  baseChg?: number;
  /** Made during the session with no live price that day: graded from the previous close, not counted. */
  noLiveBase?: boolean;
  /** No session on the graded day (a holiday): not graded. */
  closed?: boolean;
  /** No price data for the graded session after 10 days (a source outage, or older than the history reaches): given up, not graded. */
  expired?: boolean;
  /** Last time a call overdue by 48 h+ looked for its bar (ISO): retried every 6 h, not every hour. */
  checkedAt?: string;
  /** The ETF that stands in for this ticker's prices (grading follows New York hours); learned when its quotes are fetched. */
  proxy?: string;
  /** Weekly calls whose 5th day was a holiday: the session actually used. */
  gradedOn?: string;
  /** Graded from an intraday close (this source) before the official one was posted; re-graded when it is. */
  provisional?: string;
}
