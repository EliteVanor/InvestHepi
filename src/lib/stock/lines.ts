/** V_39: the numbers on a company's page: their shape (facts.ts fills it) and what may be said about them. Pure and browser-safe. */
import type { LikeToday } from "../long/math";

export interface Leg {
  symbol: string;
  pct: number;
  /** The fund whose move stands for the group or the index. */
  via?: string;
}
export type DateKind = "earnings" | "cash" | "shares" | "bonus" | "meeting" | "closed" | "early";
export interface StockDate {
  kind: DateKind;
  /** The day that matters: results, the first day a buyer no longer gets the dividend, the market's closed day. */
  date: string;
  /** Closed days: the last one. Cash dividends: the day the money is paid. */
  to?: string;
  /** Dong for each share, or new shares for every 100. */
  amount?: number;
  /** Results: before the market opens or after it closes. Early close: the hour. */
  at?: string;
}
/** Still to come. The money of a dividend may be on its way when the day without the right has passed. */
export const stillAhead = (d: StockDate, today: string) => d.date >= today || (!!d.to && d.to >= today);
export interface Filing {
  form: FormId;
  date: string;
  url: string;
  items: ItemId[];
}
export const FORMS = ["10-K", "10-Q", "8-K", "20-F", "6-K", "40-F", "DEF 14A"] as const;
export type FormId = (typeof FORMS)[number];
/** The parts of an 8-K that say what it is about. */
export const ITEMS = ["1.01", "2.01", "2.02", "5.02", "5.07"] as const;
export type ItemId = (typeof ITEMS)[number];
export interface Notice {
  title: string;
  date: string;
  url: string;
}

/** What the press wrote about a US company (Finnhub), for the days around its last move. */
export interface Report {
  title: string;
  link: string;
  source: string;
  at: string;
}
export type StockPart = "results" | "news" | "price" | "beside" | "flow" | "room" | "dates" | "notices" | "filings" | "ratios";
export interface StockDay {
  symbol: string;
  at: string;
  price?: { value: number; pct: number; session: string; live: boolean; currency?: string; source: string; stale: boolean };
  /** How common a move like this one was in the year before (long/days-like.ts). */
  like?: LikeToday;
  /** What the market and the companies of its kind did in the same session. */
  beside?: { market?: Leg; group?: Leg };
  /** Foreign investors, HOSE, HNX and UPCoM: dong bought less dong sold per session. */
  flow?: { net: number; days: { date: string; net: number | null }[] };
  /** Shares foreigners may still buy, and the most they may hold. */
  room?: { date: string; left: number; max: number };
  dates: StockDate[];
  /** What the company told its exchange (Vietnam, in Vietnamese). */
  notices?: Notice[];
  reports?: Report[];
  /** What it filed with the SEC (US). */
  filings?: Filing[];
  ratios?: { date: string; pe?: number; pb?: number; eps?: number; cap?: number };
  /** Parts that have a source for this company which did not answer. */
  missing: StockPart[];
  /** Parts nobody publishes for free and in a way we may use. */
  none: ("earnings" | "dividends" | "ratios")[];
}

export type Verdict = "still" | "market" | "group" | "less" | "alone";
/** Below this a stock "hardly moved". */
export const STILL = 0.25;
const flat = 0.1;
/** How the move compares with the market and the group: with it (at least half as much), the same way but less, or neither. */
const besideOne = (pct: number, leg?: Leg): "with" | "less" | "no" => (!leg || Math.abs(leg.pct) < flat || Math.sign(leg.pct) !== Math.sign(pct) ? "no" : Math.abs(leg.pct) >= Math.abs(pct) / 2 ? "with" : "less");
/** Null when there is nothing to compare with. */
export function verdict(pct: number, b: StockDay["beside"]): Verdict | null {
  if (!b || (!b.market && !b.group)) return null;
  if (Math.abs(pct) < STILL) return "still";
  const [m, g] = [besideOne(pct, b.market), besideOne(pct, b.group)];
  // "Its group moved, the market did not" needs both.
  if (g === "with" && !b.market) return null;
  return m === "with" ? "market" : g === "with" ? "group" : m === "less" || g === "less" ? "less" : "alone";
}

/** How full the foreign limit is, in percent of what foreigners may hold. */
export const roomUsed = (r: NonNullable<StockDay["room"]>) => Math.min(100, Math.max(0, (1 - r.left / r.max) * 100));
