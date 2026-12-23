/**
 * V_39: which company a symbol is, for its own page (`/stock/<symbol>`): its name, what it does, where it trades, and whether it
 * still does. No price is asked for a symbol we know. A US symbol we do not know is looked up once, and only when the caller's
 * limiter allows it, so somebody walking through symbols cannot start requests.
 */
import { getJson, inTime, keeper } from "../day-parts";
import { finnhubProfile, isFinnhubSymbol } from "../finnhub";
import { currentQuotes } from "../quote";
import { exactListing } from "../search";
import { isMarketWide, SYMBOL_LABELS } from "../symbols";
import { ALIASES } from "../tickers";
import { vnListings } from "../vnlist";
import { isVnSymbol } from "../vnmarket";
import { ICB, type Industry } from "./industries";
import { US_COMPANIES } from "./us-companies";

export interface Who {
  symbol: string;
  /** "market": an index, a currency, a commodity. "fund": one share that holds many. */
  kind: "company" | "fund" | "market";
  name: string;
  /** The full legal name, where we have it. */
  full?: string;
  floor?: string;
  industry?: Industry;
  /** SEC number (US). */
  cik?: number;
  /** Vietnam: the day it left the exchange. */
  delisted?: string;
  /** In a list of ours: search engines may keep the page. */
  known: boolean;
}
export type WhoRead = { kind: "ok"; who: Who } | { kind: "moved"; to: string } | { kind: "gone" } | { kind: "unsure" };

export const STOCK_RE = /^[A-Z0-9.^=\-]{1,12}$/;
const SECTOR_FUNDS = new Set(["XLK", "XLC", "XLY", "XLF", "XLI", "XLV", "XLE", "XLB", "XLP", "XLU", "XLRE", "SMH", "SOXX"]);
const FUND_NAMES: Record<string, string> = {
  SPY: "S&P 500 ETF", QQQ: "Nasdaq 100 ETF", DIA: "Dow Jones ETF", IWM: "Russell 2000 ETF", GLD: "Gold ETF", SLV: "Silver ETF", IBIT: "Bitcoin ETF", USO: "Oil ETF", VOO: "S&P 500 ETF (Vanguard)", VTI: "US stock market ETF",
  XLK: "US technology ETF", XLC: "US communication ETF", XLY: "US consumer ETF", XLF: "US financials ETF", XLI: "US industrials ETF", XLV: "US health care ETF", XLE: "US energy ETF", XLB: "US materials ETF",
  XLP: "US everyday goods ETF", XLU: "US utilities ETF", XLRE: "US property ETF", SMH: "Chip stocks ETF", SOXX: "Chip stocks ETF",
};

/* ------------------------------------------------------------- Vietnam */

interface VnExtra {
  industry: Map<string, Industry>;
  gone: Map<string, { name: string; on: string; floor: string }>;
}
const VND = "https://api-finfo.vndirect.com.vn/v4";
const DAY_MS = 24 * 3600_000;
type Row = Record<string, unknown>;
const rowsOf = (j: unknown): Row[] => ((j as { data?: unknown })?.data as Row[] | undefined) ?? [];

/** Company code → what it does. Exported for tests. */
export function parseIndustries(j: unknown): Map<string, Industry> {
  const out = new Map<string, Industry>();
  for (const r of rowsOf(j)) {
    const id = ICB[String(r.industryCode)];
    if (id) for (const code of String(r.codeList ?? "").split(",")) if (code.trim()) out.set(code.trim(), id);
  }
  return out;
}
/** Shares that left the exchanges. Exported for tests. */
export function parseGone(j: unknown): VnExtra["gone"] {
  return new Map(
    rowsOf(j)
      .filter((r) => /^[A-Z0-9]{3,10}$/.test(String(r.code)) && /^\d{4}-\d{2}-\d{2}$/.test(String(r.delistedDate)))
      .sort((a, b) => String(a.delistedDate).localeCompare(String(b.delistedDate)))
      .map((r) => [String(r.code), { name: String(r.shortName ?? r.companyName ?? r.code).trim().replace(/^CTCP\s+/i, ""), on: String(r.delistedDate), floor: String(r.floor ?? "") }]),
  );
}

const lists = keeper(4);
const full = <T extends { size: number }>(m: T, least: number): T => {
  if (m.size < least) throw new Error("short list");
  return m;
};
const industries = (now: number) => lists.get("icb", now, DAY_MS, async () => full(parseIndustries(await getJson(`${VND}/industry_classification?q=industryLevel:2&size=60&fields=industryCode,codeList`)), 100));
const goneList = (now: number) => lists.get("gone", now, DAY_MS, async () => full(parseGone(await getJson(`${VND}/stocks?q=type:STOCK,ETF~status:DELISTED&size=2000&fields=code,shortName,companyName,floor,delistedDate`)), 50));
/** Tests only. */
export const clearWho = () => {
  lists.clear();
  looked.clear();
  asked = { win: 0, n: 0 };
};

const LIST_MS = 4000;

async function vnWho(symbol: string, now: number): Promise<WhoRead> {
  const code = symbol.slice(0, -3);
  const [list, ind] = await Promise.all([vnListings(), inTime(industries(now), LIST_MS)]);
  const l = list.find((x) => x.code === code);
  if (l) {
    const industry = l.type === "ETF" ? undefined : ind?.get(code);
    return { kind: "ok", who: { symbol, kind: l.type === "ETF" ? "fund" : "company", name: l.short, ...(l.name && l.name !== l.short ? { full: l.name } : {}), floor: l.floor, ...(industry ? { industry } : {}), known: true } };
  }
  const gone = await inTime(goneList(now), LIST_MS);
  const g = gone?.get(code);
  if (g) return { kind: "ok", who: { symbol, kind: "company", name: g.name, floor: g.floor, delisted: g.on, known: false } };
  // The full listing could not be read (we hold the largest names only): "no such company" would be a guess.
  return list.length < 100 || !gone ? { kind: "unsure" } : { kind: "gone" };
}

/* ------------------------------------------------------------- everything */

/** `raw`: the last part of the address. `allowed`: asks the caller's limiter, only when a lookup is needed. */
export async function whoIs(raw: string, allowed: () => boolean, now = Date.now()): Promise<WhoRead> {
  const symbol = raw.trim().toUpperCase();
  if (!STOCK_RE.test(symbol)) return { kind: "gone" };
  if (symbol !== raw) return { kind: "moved", to: symbol };
  const label = SYMBOL_LABELS[symbol];
  if (label && isMarketWide(symbol) && !FUND_NAMES[symbol] && !isVnFund(symbol)) return { kind: "ok", who: { symbol, kind: "market", name: label, known: true } };
  if (isVnSymbol(symbol)) return symbol.startsWith("^") ? { kind: "gone" } : vnWho(symbol, now);
  if (FUND_NAMES[symbol] || SECTOR_FUNDS.has(symbol)) return { kind: "ok", who: { symbol, kind: "fund", name: FUND_NAMES[symbol], known: true } };
  const us = US_COMPANIES.get(symbol);
  if (us) return { kind: "ok", who: { ...us, kind: "company", known: true } };
  if (label || ALIASES[symbol]) return { kind: "ok", who: { symbol, kind: "company", name: label ?? ALIASES[symbol][0], known: true } };
  if (/[\^=]/.test(symbol)) return { kind: "gone" };
  // "/stock/PNJ", as people type it.
  if (/^[A-Z0-9]{3,10}$/.test(symbol) && (await vnListings()).some((x) => x.code === symbol)) return { kind: "moved", to: `${symbol}.VN` };
  return lookUp(symbol, allowed, now);
}
const isVnFund = (s: string) => isVnSymbol(s) && !s.startsWith("^");

/** Answers of the lookups, so a page opened again costs nothing: a found one for a day, a miss for ten minutes. */
const looked = new Map<string, { until: number; value: WhoRead }>();
/** Lookups a minute in this instance, whoever asks: many addresses walking through symbols are still one crowd. */
const LOOKUPS_PER_MIN = 30;
let asked = { win: 0, n: 0 };

async function lookUp(symbol: string, allowed: () => boolean, now: number): Promise<WhoRead> {
  // US codes have at most five letters; the rest of the world's have a suffix (7203.T).
  if (!isFinnhubSymbol(symbol) && !/^[A-Z0-9]{1,9}\.[A-Z]{1,3}$/.test(symbol)) return { kind: "gone" };
  const had = looked.get(symbol);
  if (had && had.until > now) return had.value;
  const win = Math.floor(now / 60_000);
  if (asked.win !== win) asked = { win, n: 0 };
  if (asked.n >= LOOKUPS_PER_MIN || !allowed()) return { kind: "unsure" };
  asked.n++;
  const found = (name: string, floor?: string, fund = false): WhoRead => ({ kind: "ok", who: { symbol, kind: fund ? "fund" : "company", name, ...(floor ? { floor } : {}), known: false } });
  // null: nobody could say. false: a source that knows its symbols does not know this one.
  const listed = (await inTime(finnhubProfile(symbol), 6000)) ?? (await inTime(exactListing(symbol), 6000));
  let value: WhoRead;
  if (listed) value = found(listed.name, listed.floor, listed.fund);
  else if (((await inTime(currentQuotes([symbol]), 6000)) ?? []).length) value = found(symbol);
  else value = { kind: listed === false ? "gone" : "unsure" };
  looked.set(symbol, { until: now + (value.kind === "ok" ? DAY_MS : value.kind === "gone" ? 600_000 : 60_000), value });
  if (looked.size > 1000) looked.delete(looked.keys().next().value!);
  return value;
}

/** "/stock/PNJ.VN", with the reader's language when it is known. */
export const stockPath = (symbol: string, lang?: string) => `/stock/${encodeURIComponent(symbol)}${lang ? `?lang=${lang}` : ""}`;
