/**
 * V_38: a home market in words. The snapshot comes from home-day.ts; every sentence is chosen by code, and a number that is
 * missing takes its sentence with it. Pure and browser-safe.
 */
import { HOME_MARKETS, localName } from "./home-markets";
import type { HomeId } from "./home-id";
import type { MsgKey, T } from "./i18n/core";
import { langInfo, type LangCode } from "./languages";
import { closeUtc, isTradingDay, lastFinishedSession, localNow, nextTradingDay, openUtc, zonedToUtc } from "./markets";
import { SESSION_BREAKS, sessionState } from "./quote-view";
import { symLabel } from "./symbols";
import type { LikeToday } from "./long/math";
import { likeLine } from "./long/like-line";
import type { TermId } from "./terms/ids";
import { oneStop } from "./one-stop";

export type HomePart = "index" | "money" | "companies" | "news";
/** How today's move compares with the days before it. `usual`: the size three in four of them stayed within, when this one did too. */
export interface MoveContext {
  k: number;
  n: number;
  usual?: number;
}
export interface HomeNews {
  title: string;
  link: string;
  source: string;
  at: string;
  lang: string;
}
export interface HomeDay {
  market: HomeId;
  at: string;
  index?: { symbol: string; price: number; changePct: number; session: string; live: boolean; source: string; context?: MoveContext; like?: LikeToday };
  money?: { value: number; changePct: number; date: string; source: string };
  /** Whose prices the companies' are. */
  companiesFrom?: string;
  companies?: { symbol: string; name: string; changePct: number; session: string }[];
  news?: HomeNews[];
  /** Parts this market has a source for that did not answer. */
  missing: HomePart[];
}

/** Below this a move is "hardly moved" (it would round to 0.0%). */
const FLAT = 0.05;

export interface HomeClock {
  state: "open" | "break" | "closed";
  /** The next change: the close, the end of the lunch break, or the next opening. */
  at: Date;
}
export function homeClock(id: HomeId, now: Date | number): HomeClock {
  const { tz, index } = HOME_MARKETS[id];
  const { date } = localNow(now, tz);
  const ms = typeof now === "number" ? now : now.getTime();
  // An exchange that opens late that day is still closed at its usual hour.
  const opens = openUtc(date, tz);
  if (isTradingDay(date, tz) && ms < opens.getTime()) return { state: "closed", at: opens };
  const st = sessionState(index, now);
  if (st === "open") return { state: "open", at: closeUtc(date, tz) };
  if (st === "break") return { state: "break", at: zonedToUtc(date, SESSION_BREAKS[tz].to, tz) };
  return { state: "closed", at: openUtc(nextTradingDay(date, tz), tz) };
}

/** Full stops that meet ("Dec. 22." at the end of a sentence). */
export const sayWith = (t: T) => (key: MsgKey, vars?: Record<string, string | number>) => oneStop(t(key, vars));
const pct = (n: number, locale: string, sign = false) => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, ...(sign ? { signDisplay: "exceptZero" as const } : {}) }).format(n / 100);
/** "+1.2%", with the plus; 0.0% has no sign. */
export const signed = (n: number, lang: LangCode) => pct(n, langInfo(lang).locale, true);
export const tone = (n: number): "up" | "down" | "" => (Math.abs(n) < FLAT ? "" : n > 0 ? "up" : "down");
export const homeDate = (date: string, lang: LangCode) => new Intl.DateTimeFormat(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export interface HomeLine {
  id: "index" | "money";
  label: string;
  term: TermId;
  value: string;
  move: number;
  text: string[];
  day: string;
  source: string;
}

export function homeLines(d: HomeDay, t: T, lang: LangCode, now: number): HomeLine[] {
  const locale = langInfo(lang).locale;
  const say = sayWith(t);
  const way = (n: number) => (Math.abs(n) < FLAT ? "flat" : n > 0 ? "up" : "down");
  const out: HomeLine[] = [];
  if (d.index) {
    const { symbol, price, changePct, session, source, context: c, like } = d.index;
    // A copy kept for days without a network is not "today" any more.
    const live = d.index.live && session === localNow(now, HOME_MARKETS[d.market].tz).date;
    const name = localName(symbol, symLabel(symbol), lang);
    const level = new Intl.NumberFormat(locale, { maximumFractionDigits: price >= 1000 ? 0 : 2 }).format(price);
    const text = [say(`home.${way(changePct)}${live ? "Now" : ""}` as MsgKey, { name, move: pct(Math.abs(changePct), locale), level, day: homeDate(session, lang) })];
    if (like) text.push(likeLine(like, changePct, t));
    else if (c) text.push(c.usual != null ? say("home.usual", { k: c.k, n: c.n, usual: pct(c.usual, locale) }) : say("home.big", { k: c.k, n: c.n }));
    // Only the daily source has some indexes, a day late: an older session must not pass for the newest one.
    const due = lastFinishedSession(symbol, now);
    if (!live && session < due) text.push(say("home.late", { day: homeDate(due, lang) }));
    out.push({ id: "index", label: name, term: "index", value: level, move: changePct, text, day: homeDate(session, lang), source });
  }
  const money = HOME_MARKETS[d.market].money;
  if (d.money && money) {
    const { value, changePct, date, source } = d.money;
    const cash = (n: number, currency: string, digits: number) => new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "name", minimumFractionDigits: Math.min(digits, 2), maximumFractionDigits: digits }).format(n);
    // Up to four digits where a hundredth is a big step (1.2772 dollars), and none the source does not have (1.07); dong and won need none.
    const digits = value >= 1000 ? 0 : value >= 50 ? 2 : value >= 2 ? 3 : 4;
    const v = cash(value, money.in, digits);
    out.push({ id: "money", label: t("home.money"), term: "exchange-rate", value: v, move: changePct, text: [say(`home.cur.${way(changePct)}` as MsgKey, { one: cash(1, money.one, 0), v, p: pct(Math.abs(changePct), locale), day: homeDate(date, lang) })], day: homeDate(date, lang), source });
  }
  return out;
}

const PART_KEY = { money: "home.money", companies: "home.companies", news: "news.title" } as const;
/** "No number right now for: ...", or nothing. */
export function homeMissing(d: HomeDay, t: T, lang: LangCode): string {
  const { index } = HOME_MARKETS[d.market];
  const list = d.missing.map((p) => (p === "index" ? localName(index, symLabel(index), lang) : t(PART_KEY[p])));
  return list.length ? t("vd.missing", { list: list.join(", ") }) : "";
}
