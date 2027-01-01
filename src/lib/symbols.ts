/** Friendly names for symbols that aren't self-explanatory. Safe to import on the client. */
export const SYMBOL_LABELS: Record<string, string> = {
  // US
  "^GSPC": "S&P 500",
  "^DJI": "Dow Jones",
  "^NDX": "Nasdaq 100",
  "^IXIC": "Nasdaq",
  "^RUT": "Russell 2000",
  // World
  "^STOXX50E": "Euro Stoxx 50",
  "^FTSE": "FTSE 100",
  "^GDAXI": "DAX",
  "^N225": "Nikkei 225",
  "^HSI": "Hang Seng",
  "000001.SS": "Shanghai",
  "^KS11": "KOSPI",
  "^BSESN": "Sensex",
  "^NSEI": "Nifty 50",
  "^FCHI": "CAC 40",
  "^IBEX": "IBEX 35",
  "BZ=F": "Brent",
  "005930.KS": "Samsung",
  "0700.HK": "Tencent",
  "7203.T": "Toyota",
  "MC.PA": "LVMH",
  TM: "Toyota",
  SONY: "Sony",
  BABA: "Alibaba",
  NVO: "Novo Nordisk",
  SAP: "SAP",
  SHEL: "Shell",
  HSBC: "HSBC",
  BHP: "BHP",
  // Vietnam
  "^VNINDEX.VN": "VN-Index",
  "^VN30.VN": "VN30",
  "^HNX.VN": "HNX",
  "^HNX30.VN": "HNX30",
  "^UPCOM.VN": "UPCoM",
  "E1VFVN30.VN": "VN30 ETF",
  // Macro
  "^VIX": "VIX",
  "^TNX": "US 10Y",
  "CL=F": "Oil",
  "GC=F": "Gold",
  "DX-Y.NYB": "Dollar",
  "BTC-USD": "Bitcoin",
  "VND=X": "USD/VND",
  "EURUSD=X": "EUR/USD",
  "JPY=X": "USD/JPY",
  "CNY=X": "USD/CNY",
  "KRW=X": "USD/KRW",
  "HKD=X": "USD/HKD",
  "GBPUSD=X": "GBP/USD",
};

/**
 * US-listed ETFs that track a Yahoo-only symbol (indexes, futures, FX). Used only when Yahoo refuses
 * the server: Nasdaq's public API prices these. The strip labels the card with the ETF, and a
 * quote's history is always one series, so moves and grading stay consistent.
 */
export const PROXIES: Record<string, string> = {
  "^GSPC": "SPY",
  "^DJI": "DIA",
  "^NDX": "QQQ",
  "^RUT": "IWM",
  "^STOXX50E": "FEZ",
  "^FTSE": "EWU",
  "^GDAXI": "EWG",
  "^N225": "EWJ",
  "^HSI": "EWH",
  "000001.SS": "ASHR",
  "^KS11": "EWY",
  "^BSESN": "INDA",
  "^NSEI": "INDA",
  "GC=F": "GLD",
  "CL=F": "USO",
  "BTC-USD": "IBIT",
  "DX-Y.NYB": "UUP",
  "^VIX": "VIXY",
};

/** Funds that track a market (the stand-ins above, the benchmarks, sector SPDRs match /^XL/ below). */
const FUNDS = new Set([...Object.values(PROXIES), "SPY", "QQQ", "SOXX", "DIA", "IWM", "GLD", "USO", "E1VFVN30.VN"]);
/** A market as a whole (an index, future, currency, crypto or fund), as opposed to one company's shares. */
export function isMarketWide(s: string): boolean {
  return s.startsWith("^") || /=|-USD$|\.NYB$/.test(s) || s === "000001.SS" || FUNDS.has(s) || /^XL[A-Z]{1,2}$/.test(s);
}

/** "^VNINDEX.VN" → "VN-Index", "FPT.VN" → "FPT", "AAPL" → "AAPL". */
export function symLabel(s: string): string {
  return SYMBOL_LABELS[s] ?? s.replace(/\.VN$/, "");
}

/** Decimals for a price: currency pairs need 4 (EUR/USD 1.1023), big-number pairs (USD/JPY, USD/VND) 2. */
export function priceDigits(symbol: string, value: number): number | undefined {
  if (!/=X$/.test(symbol)) return undefined;
  return Math.abs(value) >= 50 ? 2 : 4;
}

/** Yields are quoted in percent, not price. */
export const isPercentQuote = (s: string) => s === "^TNX";

/** The exchange's time zone, for chart labels ("9:15" in Hanoi, not New York). Every currency trades on one calendar: the yen does not rest with Tokyo's shares (V_65). */
export function exchangeTz(s: string): string {
  if (s.endsWith(".VN")) return "Asia/Ho_Chi_Minh";
  if (s.endsWith(".T") || s === "^N225") return "Asia/Tokyo";
  if (s.endsWith(".KS") || s === "^KS11") return "Asia/Seoul";
  if (s.endsWith(".HK") || s === "^HSI") return "Asia/Hong_Kong";
  if (s.endsWith(".SS") || s.endsWith(".SZ")) return "Asia/Shanghai";
  if (s.endsWith(".L") || s === "^FTSE") return "Europe/London";
  if (s.endsWith(".DE") || s === "^GDAXI" || s === "^STOXX50E") return "Europe/Berlin";
  if (s.endsWith(".PA") || s === "^FCHI") return "Europe/Paris";
  if (s.endsWith(".MC") || s === "^IBEX") return "Europe/Madrid";
  if (s.endsWith(".BO") || s.endsWith(".NS") || s === "^BSESN" || s === "^NSEI") return "Asia/Kolkata";
  return "America/New_York";
}

/** Every symbol we take from an address or a source: "PNJ.VN", "^GSPC", "EURUSD=X", "BRK-B". */
export const SYMBOL_RE = /^[A-Z0-9.^=\-]{1,12}$/;
