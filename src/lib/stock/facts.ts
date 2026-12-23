/**
 * V_39: a company's numbers and dates, read when somebody opens its page and shared by everybody who does. No Redis command.
 *
 * Sources, tested Dec 23 2026 (each part has its own read, time limit and last good value; a dead one takes only its own lines):
 *  - prices: quote.ts, the same reading as every other screen;
 *  - VNDirect `foreigns` (dong bought and sold, `currentRoom` = shares foreigners may still buy, `totalRoom` = the most they may
 *    hold), `events` (`effectiveDate` = the first day without the right, checked against PNJ's January 2026 dividend in the
 *    Vietnamese press), `news` (what the company told its exchange, with the exchange's own address), `ratios/latest`: P/E 51006,
 *    P/B 51012, market value 51003, profit a share 53007. Each code was recomputed for PNJ, VNM and VCB from the price, the
 *    book value (51035) and the number of shares (51004) before use. The dividend yield (51033) could not be recomputed: left out;
 *  - Finnhub: the next results of a US company, and the reports of the last days that name it (our key);
 *  - data.sec.gov: what a US company filed. It answers a plain client name; no address of ours is sent.
 * Nobody publishes Vietnamese results dates or US dividend dates freely in a way a server may read: the page says so.
 */
import { INDEX_ENDS } from "../config";
import { dayIn } from "../dates";
import { getJson, inTime, keeper } from "../day-parts";
import { finnhubNews, finnhubNextEarnings } from "../finnhub";
import { daysLike } from "../long/days-like";
import { nextBreaks, nextEarlyClose } from "../market-breaks";
import { sessionState } from "../quote-view";
import { currentQuotes, type CurrentQuote } from "../quote";
import { exchangeTz } from "../symbols";
import { parseFlow, parseSectors } from "../vn-day";
import { SECTOR_INDEXES, type SectorId } from "../vn-day-lines";
import { US_FUND, type Industry } from "./industries";
import { FORMS, ITEMS, type Filing, type FormId, type ItemId, type Notice, type StockDate, type StockDay } from "./lines";
import { isTip } from "./headline";
import { namesCompany } from "./names";
import type { Who } from "./who";

const VND = "https://api-finfo.vndirect.com.vn/v4";
type Row = Record<string, unknown>;
const rowsOf = (j: unknown): Row[] => ((j as { data?: unknown })?.data as Row[] | undefined) ?? [];
const num = (v: unknown) => (typeof v === "number" ? v : NaN);
const day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(0, 10) : "");

/* ------------------------------------------------------------- parsing (pure, tested) */

const EVENT: Record<string, StockDate["kind"]> = { DIVIDEND: "cash", STOCKDIV: "shares", KINDDIV: "bonus", MEETING: "meeting" };
/** Dividends and meetings: everything still to come and the two latest past dividends, newest first. */
export function parseEvents(j: unknown, today: string): StockDate[] {
  const seen = new Set<string>();
  const all = rowsOf(j).flatMap((r): StockDate[] => {
    const kind = EVENT[String(r.type)];
    const date = day(r.effectiveDate);
    if (!kind || !date || (seen.has(kind + date) || !seen.add(kind + date))) return [];
    const paid = kind === "cash" ? day(r.actualDate) || day(r.expiredDate) : "";
    const amount = kind === "cash" ? num(r.dividend) : kind === "meeting" ? NaN : num(r.ratio);
    // A dividend without its size says too little, and a size of 0 is a gap in the table.
    if (kind !== "meeting" && !(amount > 0)) return [];
    return [{ kind, date, ...(paid ? { to: paid } : {}), ...(amount > 0 ? { amount } : {}) }];
  });
  // The money may still be on its way when the day without the right has passed.
  const ahead = (d: StockDate) => d.date >= today || (!!d.to && d.to >= today);
  const past = all.filter((d) => !ahead(d) && d.kind !== "meeting").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  return [...all.filter(ahead), ...past].sort((a, b) => b.date.localeCompare(a.date));
}

export function parseRoom(j: unknown): StockDay["room"] | null {
  for (const r of rowsOf(j).sort((a, b) => day(b.tradingDate).localeCompare(day(a.tradingDate)))) {
    const [left, max, date] = [num(r.currentRoom), num(r.totalRoom), day(r.tradingDate)];
    if (date && max > 0 && left >= 0 && left <= max) return { date, left, max };
  }
  return null;
}

export function parseNotices(j: unknown): Notice[] {
  return rowsOf(j)
    .map((r) => ({ title: String(r.newsTitle ?? "").trim().slice(0, 200), date: day(r.newsDate), url: String(r.newsUrl ?? "") }))
    .filter((n) => n.title && n.date && /^https:\/\/([a-z0-9-]+\.)*(hsx|hnx)\.vn\//.test(n.url))
    .slice(0, 5);
}

const RATIO = { pe: "51006", pb: "51012", cap: "51003", eps: "53007" } as const;
export function parseRatios(j: unknown): StockDay["ratios"] | null {
  const by = new Map(rowsOf(j).map((r) => [String(r.itemCode), r]));
  const out: NonNullable<StockDay["ratios"]> = { date: "" };
  for (const [k, code] of Object.entries(RATIO) as [keyof typeof RATIO, string][]) {
    const v = num(by.get(code)?.value);
    // A loss has no price-to-profit ratio; the profit itself may be below zero.
    if (Number.isFinite(v) && (v > 0 || (k === "eps" && v < 0))) out[k] = v;
  }
  out.date = day(by.get(RATIO.pe)?.reportDate) || day(by.get(RATIO.eps)?.reportDate) || day(by.get(RATIO.cap)?.reportDate);
  if (out.eps != null && out.eps < 0) delete out.pe;
  return out.date && (out.pe != null || out.pb != null || out.cap != null || out.eps != null) ? out : null;
}

export function parseFilings(j: unknown, cik: number, max = 6): Filing[] {
  const r = (j as { filings?: { recent?: Record<string, unknown[]> } })?.filings?.recent;
  const col = (k: string) => (Array.isArray(r?.[k]) ? (r![k] as unknown[]) : []);
  const [form, date, acc, doc, items] = ["form", "filingDate", "accessionNumber", "primaryDocument", "items"].map(col);
  const out: Filing[] = [];
  for (let i = 0; i < form.length && out.length < max; i++) {
    const f = FORMS.find((x) => x === form[i]) as FormId | undefined;
    const [a, d, when] = [String(acc[i] ?? ""), String(doc[i] ?? ""), day(date[i])];
    if (!f || !when || !/^\d{10}-\d{2}-\d{6}$/.test(a) || !/^[\w.\-/]+$/.test(d) || d.includes("..")) continue;
    out.push({ form: f, date: when, url: `https://www.sec.gov/Archives/edgar/data/${cik}/${a.replace(/-/g, "")}/${d}`, items: String(items[i] ?? "").split(",").filter((x): x is ItemId => (ITEMS as readonly string[]).includes(x)) });
  }
  return out;
}

/* ------------------------------------------------------------- what it is compared with */

/** HOSE's own sector index for a line of business; none where HOSE splits it between two. */
const HOSE_SECTOR: Partial<Record<Industry, SectorId>> = {
  banks: "VNFIN", insurance: "VNFIN", finance: "VNFIN", realestate: "VNREAL", industrial: "VNIND", transport: "VNIND", metals: "VNMAT", chemicals: "VNMAT",
  food: "VNCONS", retail: "VNCOND", household: "VNCOND", cars: "VNCOND", tech: "VNIT", oil: "VNENE", utilities: "VNUTI", health: "VNHEAL",
};
const INDEX_BY_ZONE: Record<string, string> = {
  "Asia/Tokyo": "^N225", "Asia/Seoul": "^KS11", "Asia/Hong_Kong": "^HSI", "Asia/Shanghai": "000001.SS", "Europe/London": "^FTSE", "Europe/Berlin": "^GDAXI", "Europe/Paris": "^FCHI",
  "Europe/Madrid": "^IBEX", "Asia/Kolkata": "^NSEI", "America/New_York": "^GSPC",
};
export function marketIndex(who: Pick<Who, "symbol" | "floor">, now: Date): string {
  if (!who.symbol.endsWith(".VN")) return INDEX_BY_ZONE[exchangeTz(who.symbol)] ?? "^GSPC";
  const own = who.floor === "HNX" ? "^HNX.VN" : who.floor === "UPCOM" ? "^UPCOM.VN" : "^VNINDEX.VN";
  return INDEX_ENDS[own] && dayIn("Asia/Ho_Chi_Minh", now) >= INDEX_ENDS[own] ? "^VNINDEX.VN" : own;
}

/* ------------------------------------------------------------- reading */

const SOURCE: Record<string, string> = { yahoo: "Yahoo", nasdaq: "Nasdaq", dnse: "DNSE", vietcap: "Vietcap", vndirect: "VNDirect", "vndirect-world": "VNDirect", eastmoney: "Eastmoney", finnhub: "Finnhub" };
const HOUR = 3600_000;
/** A few hundred companies in memory, all their parts together. */
const parts = keeper(1500);
/** Tests only. */
export const clearFacts = parts.clear;
const PART_MS = 6000;

const back = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);

export async function stockDay(who: Who, now = new Date()): Promise<StockDay> {
  const { symbol } = who;
  const vn = symbol.endsWith(".VN");
  const code = symbol.replace(/\.VN$/, "");
  const tz = exchangeTz(symbol);
  const today = dayIn(tz, now);
  const at = now.getTime();
  const open = sessionState(symbol, now) === "open";
  const out: StockDay = { symbol, at: now.toISOString(), dates: [], missing: [], none: [] };
  if (who.delisted) return out;

  const company = who.kind === "company";
  const ny = !vn && company && tz === "America/New_York";
  const index = marketIndex(who, now);
  const fund = ny && who.industry ? US_FUND[who.industry] : undefined;
  const sector = vn && company && who.floor === "HOSE" && who.industry ? HOSE_SECTOR[who.industry] : undefined;
  const part = <T>(on: unknown, key: string, ms: number, read: () => Promise<T>): Promise<T | null> => (on ? inTime(parts.get(key, at, ms, read), PART_MS) : Promise.resolve(null));
  const quote = (s: string) =>
    part(true, `q:${s}`, open ? 60_000 : 10 * 60_000, async (): Promise<CurrentQuote> => {
      const [q] = await currentQuotes([s], { now });
      if (!q) throw new Error("no quote");
      return q;
    });
  const dayMs = open ? 10 * 60_000 : 30 * 60_000;
  const [q, m, g, sectors, foreign, events, notices, ratios, filings, results, press] = await Promise.all([
    quote(symbol),
    company || who.kind === "fund" ? (index === symbol ? null : quote(index)) : null,
    fund ? quote(fund) : null,
    part(sector, "sectors", dayMs, async () => {
      const s = parseSectors(await getJson(`${VND}/vnmarket_prices?q=code:${SECTOR_INDEXES.join(",")}~date:gte:${back(now, 14)}&sort=date:desc&size=30&fields=code,date,pctChange`));
      if (!s) throw new Error("no sectors");
      return s;
    }),
    part(vn && company, `flow:${code}`, dayMs, () => getJson(`${VND}/foreigns?q=code:${code}&size=20&sort=tradingDate:desc&fields=tradingDate,buyVal,sellVal,totalRoom,currentRoom`)),
    part(vn && company, `events:${code}`, 6 * HOUR, () => getJson(`${VND}/events?q=code:${code}~locale:VN~type:DIVIDEND,STOCKDIV,KINDDIV,MEETING&size=12&sort=effectiveDate:desc`)),
    part(vn && company, `notices:${code}`, HOUR, () => getJson(`${VND}/news?q=tagCodes:${code}~newsGroup:disclosure&size=8&sort=newsDate:desc&fields=newsTitle,newsDate,newsUrl`)),
    part(vn && company, `ratios:${code}`, 6 * HOUR, () => getJson(`${VND}/ratios/latest?filter=itemCode:${Object.values(RATIO).join(",")}&where=code:${code}&order=reportDate&fields=itemCode,value,reportDate`)),
    part(who.cik, `sec:${who.cik}`, HOUR, async () => parseFilings(await getJson(`https://data.sec.gov/submissions/CIK${String(who.cik).padStart(10, "0")}.json`), who.cik!)),
    part(ny, `next:${symbol}`, 12 * HOUR, async () => {
      const r = await finnhubNextEarnings(symbol, today);
      if (!r) throw new Error("no answer");
      return r;
    }),
    part(ny, `news:${symbol}`, open ? 10 * 60_000 : 20 * 60_000, async () => {
      const r = await finnhubNews(symbol, back(now, 5), back(now, 0));
      if (!r) throw new Error("no answer");
      return r.filter((n) => namesCompany(n.title, who) && !isTip(n.title)).slice(0, 25);
    }),
  ]);

  // An ETF's price is not an index's level, but its move of the day is the index's move of the day.
  if (q) out.price = { value: q.price, pct: q.changePct, session: q.session, live: q.intraday && q.state === "open" && !q.stale, ...(q.currency ? { currency: q.currency } : {}), source: SOURCE[q.source] ?? q.source, stale: q.stale };
  else out.missing.push("price");
  const like = q && !q.stale ? await daysLike(symbol, q.session, q.changePct) : null;
  if (like) out.like = like;
  if (who.kind === "market") return withClosings(out, tz, today);

  if (q) {
    // Moves of different days side by side would compare nothing.
    const leg = (x: CurrentQuote | null) => (x && x.session === q.session && !x.stale === !q.stale ? { symbol: x.symbol, pct: x.changePct, ...(x.via ? { via: x.via } : {}) } : undefined);
    const market = leg(m);
    const row = sector && sectors?.date === q.session ? sectors.rows.find((r) => r.id === sector) : undefined;
    const group = fund ? leg(g) : row ? { symbol: row.id, pct: row.pct } : undefined;
    if (market || group) out.beside = { ...(market ? { market } : {}), ...(group ? { group } : {}) };
    else out.missing.push("beside");
  }

  if (vn && company) {
    const days = foreign ? parseFlow(foreign) : [];
    const known = days.flatMap((d) => d.net ?? []);
    if (known.length) out.flow = { net: known.reduce((a, b) => a + b, 0), days };
    else out.missing.push("flow");
    const room = foreign ? parseRoom(foreign) : null;
    if (room) out.room = room;
    else out.missing.push("room");
    if (events) out.dates = parseEvents(events, today);
    else out.missing.push("dates");
    const said = notices ? parseNotices(notices) : null;
    if (said) out.notices = said;
    else out.missing.push("notices");
    const r = ratios ? parseRatios(ratios) : null;
    if (r) out.ratios = r;
    else out.missing.push("ratios");
    out.none.push("earnings");
  } else if (company) {
    if (results && results !== "none") out.dates.push({ kind: "earnings", date: results.date, ...(results.hour ? { at: results.hour } : {}) });
    else if (results !== "none" && ny) out.missing.push("results");
    if (press) out.reports = press;
    else if (ny) out.missing.push("news");
    if (filings) out.filings = filings;
    else if (who.cik) out.missing.push("filings");
    out.none.push(...(ny ? [] : (["earnings"] as const)), "dividends", "ratios");
  }
  return withClosings(out, tz, today);
}

/** The exchange's next closed days and early close, with the company's own dates. */
function withClosings(out: StockDay, tz: string, today: string): StockDay {
  const early = nextEarlyClose(tz, today);
  const shut: StockDate[] = [...nextBreaks(tz, today).map((b) => ({ kind: "closed" as const, date: b.from, ...(b.to !== b.from ? { to: b.to } : {}) })), ...(early ? [{ kind: "early" as const, date: early.date, at: early.at }] : [])];
  out.dates = [...out.dates, ...shut].sort((a, b) => b.date.localeCompare(a.date));
  return out;
}
