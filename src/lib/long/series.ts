/** V_40: what "The long view" can show. Pure and browser-safe; the reading is in read.ts. */
import type { Row } from "./math";
import { DAY_MS } from "../dates";

/** The two with decades first, then gold and the dong, then the other exchanges, for which our source begins in January 2023. */
export const LONG_IDS = ["vnindex", "sp500", "gold", "sjc", "dollar", "nikkei", "kospi", "shanghai", "hangseng", "dax", "cac", "ftse", "nifty"] as const;
export type LongId = (typeof LONG_IDS)[number];
export const isLongId = (v: unknown): v is LongId => (LONG_IDS as readonly unknown[]).includes(v);

/** The moneys a series in dollars can be shown in. Not the dong: no free source has its rate for more than a year (Dec 23 2026). */
export const MONEYS = ["USD", "EUR", "JPY", "KRW", "CNY", "GBP"] as const;
export type Money = (typeof MONEYS)[number];
export const isMoney = (v: unknown): v is Money => (MONEYS as readonly unknown[]).includes(v);
export type RateId = `rate-${Exclude<Money, "USD">}`;
export const isRateId = (v: unknown): v is RateId => typeof v === "string" && v.startsWith("rate-") && v !== "rate-USD" && isMoney(v.slice(5));

export interface LongMeta {
  /** One value a trading day, or the average of a month. */
  every: "day" | "month";
  /** A price in dollars can be shown in another money; an index's points and a price in dong stay as they are. */
  dollars?: true;
  /** A fund could copy it, or people buy it: the monthly plan makes sense. Nobody saves in an exchange rate. */
  save?: true;
  source: string;
  url: string;
  /** The symbol the rest of the app uses for it. */
  symbol: string;
  /** The money somebody would pay in with, as a currency code. */
  cash: string;
}
const EXCHANGE = { every: "day", save: true, source: "VNDirect", url: "https://dstock.vndirect.com.vn/" } as const;
export const LONG: Record<LongId, LongMeta> = {
  vnindex: { every: "day", save: true, source: "DNSE", url: "https://banggia.dnse.com.vn/", symbol: "^VNINDEX.VN", cash: "VND" },
  sp500: { every: "month", dollars: true, save: true, source: "Robert Shiller", url: "https://github.com/datasets/s-and-p-500", symbol: "^GSPC", cash: "USD" },
  gold: { every: "month", dollars: true, save: true, source: "World Bank", url: "https://github.com/datasets/gold-prices", symbol: "GC=F", cash: "USD" },
  sjc: { every: "day", source: "CafeF", url: "https://cafef.vn/du-lieu/gia-vang-hom-nay/trong-nuoc.chn", symbol: "SJC", cash: "VND" },
  dollar: { every: "day", source: "VNDirect", url: "https://dstock.vndirect.com.vn/", symbol: "VND=X", cash: "VND" },
  nikkei: { ...EXCHANGE, symbol: "^N225", cash: "JPY" },
  kospi: { ...EXCHANGE, symbol: "^KS11", cash: "KRW" },
  shanghai: { ...EXCHANGE, symbol: "000001.SS", cash: "CNY" },
  hangseng: { ...EXCHANGE, symbol: "^HSI", cash: "HKD" },
  dax: { ...EXCHANGE, symbol: "^GDAXI", cash: "EUR" },
  cac: { ...EXCHANGE, symbol: "^FCHI", cash: "EUR" },
  ftse: { ...EXCHANGE, symbol: "^FTSE", cash: "GBP" },
  nifty: { ...EXCHANGE, symbol: "^NSEI", cash: "INR" },
};
/** Which long series stands for an index on the rest of the app. */
export const longOf = (symbol: string): LongId | null => LONG_IDS.find((id) => LONG[id].symbol === symbol) ?? null;

export const PERIODS = ["1", "5", "10", "20", "all"] as const;
export type Period = (typeof PERIODS)[number];
export const isPeriod = (v: unknown): v is Period => (PERIODS as readonly unknown[]).includes(v);

/** The first payment in an address: "2016-12". */
export const isStart = (v: unknown): v is string => typeof v === "string" && /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(v);

/** As it travels: days counted from 1970-01-01, so ten years of daily values stay small. `div`: dividends a year at each row (S&P 500). */
export interface LongReply {
  id: LongId | RateId;
  at: string;
  d: number[];
  v: number[];
  div?: (number | null)[];
  /** US consumer prices at each row (S&P 500): what turns old dollars into today's. */
  cpi?: (number | null)[];
}
export const pack = (rows: readonly Row[]): Pick<LongReply, "d" | "v"> => ({ d: rows.map(([d]) => Date.parse(d) / DAY_MS), v: rows.map(([, v]) => Number(v.toPrecision(8))) });
export const unpack = (r: Pick<LongReply, "d" | "v">): Row[] => r.d.map((d, i) => [new Date(d * DAY_MS).toISOString().slice(0, 10), r.v[i]] as const);

/** What the page shows. */
export interface LongAsk {
  i: LongId;
  beside: LongId | null;
  y: Period;
  money: Money;
  /** First payment, "YYYY-MM"; null: at the start of the period. */
  start: string | null;
}

/** From an address to what it asks for: anything unknown is the usual. */
export function longAsk(q: Record<string, unknown>, lang: string): LongAsk {
  const i = isLongId(q.i) ? q.i : lang === "vi" ? "vnindex" : "sp500";
  return { i, beside: isLongId(q.with) && q.with !== i ? q.with : null, y: isPeriod(q.y) ? q.y : "10", money: isMoney(q.in) ? q.in : "USD", start: isStart(q.from) ? q.from : null };
}

/** And back: the page's address with what it shows, for links from elsewhere and for sharing. */
export function longPath(o: { lang?: string } & Partial<LongAsk> = {}): string {
  const q = new URLSearchParams(Object.entries({ i: o.i, with: o.beside, y: o.y, in: o.money === "USD" ? null : o.money, from: o.start, lang: o.lang }).filter((e): e is [string, string] => !!e[1]));
  return q.size ? `/long?${q}` : "/long";
}

/** What the monthly field starts with: a sum a person saves, in that money. */
export const FIRST_AMOUNT: Record<string, number> = { VND: 1_000_000, USD: 100, EUR: 100, GBP: 100, JPY: 10_000, KRW: 100_000, CNY: 500, HKD: 500, INR: 2_000 };
