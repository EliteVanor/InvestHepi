/**
 * V_40: decades of values, from sources that answer a server without a key. Checked Dec 23 2026:
 *  - VN-Index: DNSE's daily closes since July 28 2000 (6,391 days);
 *  - S&P 500: Robert Shiller's monthly data (each month is the average of its daily closes; dividends a year beside it), as the open
 *    data set `datasets/s-and-p-500` on GitHub keeps it (public domain licence). March 2009 reads 757.13, as it should;
 *  - gold in dollars: the World Bank's monthly averages, `datasets/gold-prices`;
 *  - dollars into euros, yen, won, yuan, pounds: the Federal Reserve's monthly averages, `datasets/exchange-rates`;
 *  - SJC gold: CafeF's daily prices, about two years back;
 *  - dollars into dong: VNDirect's daily table, which keeps one year; the other exchanges' indexes there begin on January 26 2023.
 * One read per series and instance, kept half a day; the CDN answers most readers. No database command.
 */
import { keeper, getJson } from "../day-parts";
import { parseGold } from "../vn-day";
import { parseDnse } from "../vnmarket";
import { parseWorld, VND_WORLD, withoutClosedDays, withoutSlips } from "../worldmarket";
import type { Row } from "./math";
import { LONG, pack, type LongId, type LongReply, type RateId } from "./series";
import { USER_AGENT } from "../user-agent";

const SETS = "https://raw.githubusercontent.com/datasets";
const HOUR = 3600_000;
const TIMEOUT_MS = 10_000;

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "text/csv, text/plain" }, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}`);
  return res.text();
}
/** Rows of a plain CSV by column name; none of these files quotes a cell. Exported for tests. */
export function csv(text: string): Record<string, string>[] {
  const [head = "", ...lines] = text.trim().split(/\r?\n/);
  const names = head.split(",").map((h) => h.trim());
  return lines.map((l) => Object.fromEntries(l.split(",").map((c, i) => [names[i] ?? i, c.trim()])));
}
const DATE = /^\d{4}-\d{2}(-\d{2})?$/;
const row = (d: string | undefined, v: string | undefined): [string, number] | null => (d && DATE.test(d) && Number(v) > 0 ? [`${d.slice(0, 7)}-01`, Number(v)] : null);

/** S&P's own index begins in 1926 (90 companies, 500 since 1957); older values were put together later. */
const SP_FROM = "1926-01-01";
/** Until August 1971 the dollar price of gold was fixed by law. */
const GOLD_FROM = "1971-08-01";

const above = (v: string | undefined) => (Number(v) > 0 ? Number(v) : null);
export function parseShiller(text: string): { rows: Row[]; div: (number | null)[]; cpi: (number | null)[] } {
  const all = csv(text).flatMap((r) => {
    const x = row(r.Date, r.SP500);
    return x && x[0] >= SP_FROM ? [{ x, div: above(r.Dividend), cpi: above(r["Consumer Price Index"]) }] : [];
  });
  return { rows: all.map((r) => r.x), div: all.map((r) => r.div), cpi: all.map((r) => r.cpi) };
}
export const parseGoldMonths = (text: string): Row[] =>
  csv(text).flatMap((r) => {
    const x = row(r.Date, r.Price);
    return x && x[0] >= GOLD_FROM ? [x] : [];
  });
const COUNTRY: Record<RateId, string> = { "rate-EUR": "Euro", "rate-JPY": "Japan", "rate-KRW": "South Korea", "rate-CNY": "China", "rate-GBP": "United Kingdom" };
/** How much of each money one dollar buys, by month. */
export function parseRates(text: string): Map<string, Row[]> {
  const out = new Map<string, Row[]>(Object.values(COUNTRY).map((c) => [c, []]));
  for (const r of csv(text)) {
    const x = row(r.Date, r["Exchange rate"]);
    if (x) (out.get(r.Country) as [string, number][] | undefined)?.push(x);
  }
  return out;
}

const hanoiDay = (t: number) => new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 10);
async function vnIndex(now: number): Promise<Row[]> {
  const to = Math.floor(now / 1000) + 3600;
  const j = await getJson(`https://services.entrade.com.vn/chart-api/v2/ohlcs/index?from=946684800&to=${to}&symbol=VNINDEX&resolution=1D`);
  return parseDnse(j, true).map((b) => [hanoiDay(b.t), b.c] as const);
}

/** One line of VNDirect's daily tables, all it has. */
async function vndirect(symbol: string): Promise<Row[]> {
  const { table, code } = VND_WORLD[symbol];
  const date = table === "stock_prices" ? "date" : "tradingDate";
  const j = await getJson(`https://api-finfo.vndirect.com.vn/v4/${table}?q=code:${encodeURIComponent(code)}&sort=${date}:desc&size=3000&page=1`);
  return withoutClosedDays(symbol, withoutSlips(parseWorld(j, table).get(code) ?? [])).map((b) => [new Date(b.t * 1000).toISOString().slice(0, 10), b.c] as const);
}
const sjc = async (): Promise<Row[]> => parseGold(await getJson("https://cafef.vn/du-lieu/Ajax/ajaxgoldpricehistory.ashx?index=all")).days.map((d) => [d.date, d.sell] as const);

const kept = keeper(16);
/** Shorter than this is no series, and an answer cut off in the middle must not be kept for half a day. */
const LEAST_ROWS = 24;
const full = <T extends readonly unknown[]>(rows: T): T => {
  if (rows.length < LEAST_ROWS) throw new Error("long: too few rows");
  return rows;
};

export async function longSeries(id: LongId | RateId, now = Date.now()): Promise<LongReply | null> {
  const day = <R>(key: string, read: () => Promise<R>, hours = 12) => kept.get(key, now, hours * HOUR, read);
  const reply = (rows: readonly Row[] | null | undefined): LongReply | null => (rows?.length ? { id, at: new Date(now).toISOString(), ...pack(rows) } : null);
  switch (id) {
    // The day's close arrives in the afternoon.
    case "vnindex":
      return reply(await day(id, async () => full(await vnIndex(now)), 1));
    case "sp500": {
      const r = await day(id, async () => {
        const s = parseShiller(await getText(`${SETS}/s-and-p-500/main/data/data.csv`));
        full(s.rows);
        return s;
      });
      const out = reply(r?.rows);
      return out && r ? { ...out, div: r.div, cpi: r.cpi } : null;
    }
    case "gold":
      return reply(await day(id, async () => full(parseGoldMonths(await getText(`${SETS}/gold-prices/main/data/monthly.csv`)))));
    case "sjc":
      return reply(await day(id, async () => full(await sjc()), 3));
    case "rate-EUR":
    case "rate-JPY":
    case "rate-KRW":
    case "rate-CNY":
    case "rate-GBP": {
      const all = await day("rates", async () => {
        const m = parseRates(await getText(`${SETS}/exchange-rates/main/data/monthly.csv`));
        full(m.get("Euro")!);
        return m;
      });
      return reply(all?.get(COUNTRY[id]));
    }
    default:
      return reply(await day(id, async () => full(await vndirect(LONG[id].symbol)), 3));
  }
}
/** Tests only. */
export const clearLong = () => kept.clear();
