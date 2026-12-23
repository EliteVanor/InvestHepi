/** V_40: from the read series to what the page and the share picture show. Pure and browser-safe. */
import { langInfo, type LangCode } from "../languages";
import { falls, growth, inMoney, shift, since, type Fall, type Row } from "./math";
import { LONG, PERIODS, unpack, type LongId, type LongReply, type Period } from "./series";

/** Dividends put back in: each month's twelfth of the yearly dividend buys more at that month's value. The last known one stands for the newest months. */
export function withDividends(rows: Row[], div: (number | null)[]): Row[] {
  let units = 1;
  let known = 0;
  return rows.map(([d, v], i) => {
    known = div[i] ?? known;
    if (i) units *= 1 + known / 12 / v;
    return [d, v * units] as const;
  });
}

/** Old dollars as dollars of the newest month: a month whose prices are not known is left out. */
export function inPricesOfToday(rows: Row[], prices: LongReply): Row[] {
  const by = new Map(unpack(prices).flatMap(([d], i) => (prices.cpi?.[i] ? [[d.slice(0, 7), prices.cpi[i]!] as const] : [])));
  const now = [...by.values()].at(-1);
  return now ? rows.flatMap(([d, v]) => (by.has(d.slice(0, 7)) ? [[d, (v * now) / by.get(d.slice(0, 7))!] as const] : [])) : rows;
}

export function rowsOf(r: LongReply, o: { dividends?: boolean; rate?: LongReply | null; prices?: LongReply | null } = {}): Row[] {
  const rows = o.dividends && r.div ? withDividends(unpack(r), r.div) : unpack(r);
  if (o.prices?.cpi) return inPricesOfToday(rows, o.prices);
  return o.rate ? inMoney(rows, unpack(o.rate)) : rows;
}

/** The periods this series is long enough for. "All" is always one of them. */
export function periodsOf(rows: Row[]): Period[] {
  const [first, last] = [rows[0]?.[0], rows.at(-1)?.[0]];
  return PERIODS.filter((p) => p === "all" || (!!first && !!last && first <= shift(last, -12 * Number(p)) && since(rows, shift(last, -12 * Number(p))).length > 2));
}
export const startOf = (rows: Row[], period: Period): string => (period === "all" ? rows[0][0] : shift(rows.at(-1)![0], -12 * Number(period)));

export interface LongView {
  rows: Row[];
  period: Period;
  periods: Period[];
  growth: ReturnType<typeof growth>;
  falls: Fall[];
}
export function longView(all: Row[], asked: Period): LongView | null {
  if (all.length < 3) return null;
  const periods = periodsOf(all);
  const period = periods.includes(asked) ? asked : "all";
  const from = startOf(all, period);
  const rows = since(all, from);
  return { rows, period, periods, growth: growth(rows), falls: falls(all, { from: rows[0][0] }) };
}

/** Whole months between two days, for "23 months" and "9 years". */
export function monthsBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + m2 - m1 - (d2 < d1 ? 1 : 0));
}

export interface LongFormat {
  date: (d: string) => string;
  month: (d: string) => string;
  pct: (n: number, digits?: number) => string;
  signed: (n: number, digits?: number) => string;
  value: (n: number) => string;
  cash: (n: number) => string;
  /** "3 weeks", "23 months", "9 years 2 months". */
  span: (a: string, b: string) => string;
}
export function longFormat(lang: LangCode, id: LongId, cash: string): LongFormat {
  const { locale } = langInfo(lang);
  const at = (d: string) => new Date(`${d}T12:00:00Z`);
  const fine = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const byMonth = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" });
  const pct = (n: number, digits: number, sign: boolean) => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits, ...(sign ? { signDisplay: "exceptZero" as const } : {}) }).format(n / 100).replace(/^-/, "−");
  const unit = (n: number, u: "week" | "month" | "year") => new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "long" }).format(n);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: cash, currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return {
    date: (d) => (LONG[id].every === "month" ? byMonth : fine).format(at(d)),
    month: (d) => byMonth.format(at(d)),
    pct: (n, digits = Math.abs(n) < 10 ? 1 : 0) => pct(n, digits, false),
    signed: (n, digits = Math.abs(n) < 10 ? 1 : 0) => pct(n, digits, true),
    value: (n) => new Intl.NumberFormat(locale, { maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n),
    cash: (n) => money.format(Math.round(n)),
    span: (a, b) => {
      const m = monthsBetween(a, b);
      if (m < 2) return unit(Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 604_800_000)), "week");
      if (m < 24) return unit(m, "month");
      return [unit(Math.floor(m / 12), "year"), ...(m % 12 ? [unit(m % 12, "month")] : [])].join(" ");
    },
  };
}
export const moneyName = (code: string, lang: LangCode) => new Intl.DisplayNames(langInfo(lang).locale, { type: "currency" }).of(code) ?? code;
