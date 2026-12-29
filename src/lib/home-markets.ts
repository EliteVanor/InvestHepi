/** V_38: the eleven home markets: the index, the currency, five large companies, and the first guess. Pure and browser-safe. */
import type { HomeId } from "./home-id";
import { nameFmt } from "./intl";

export interface HomeMarket {
  /** ISO region, for its name in every language (`marketName`). */
  region: string;
  /** The exchange's clock and calendar (holidays.ts). */
  tz: string;
  index: string;
  /** The daily rate shown: one unit of `one` in `in`. Missing: no free source has it (Indian rupee, Dec 22 2026). */
  money?: { symbol: string; one: string; in: string };
  /**
   * Five large companies with a price this server can read: shares at home for Vietnam and the US, elsewhere the companies'
   * own New York listings (each answered on Dec 22 2026). Samsung, Tencent, Siemens or LVMH have none, so they are not here.
   */
  companies: readonly (readonly [symbol: string, name: string])[];
}

export const HOME_MARKETS: Record<HomeId, HomeMarket> = {
  vn: { region: "VN", tz: "Asia/Ho_Chi_Minh", index: "^VNINDEX.VN", money: { symbol: "VND=X", one: "USD", in: "VND" }, companies: [["VCB.VN", "Vietcombank"], ["VIC.VN", "Vingroup"], ["VHM.VN", "Vinhomes"], ["FPT.VN", "FPT"], ["HPG.VN", "Hòa Phát"]] },
  us: { region: "US", tz: "America/New_York", index: "^GSPC", money: { symbol: "EURUSD=X", one: "EUR", in: "USD" }, companies: [["AAPL", "Apple"], ["NVDA", "Nvidia"], ["MSFT", "Microsoft"], ["AMZN", "Amazon"], ["GOOGL", "Alphabet"]] },
  jp: { region: "JP", tz: "Asia/Tokyo", index: "^N225", money: { symbol: "JPY=X", one: "USD", in: "JPY" }, companies: [["TM", "Toyota"], ["SONY", "Sony"], ["MUFG", "MUFG"], ["SMFG", "SMFG"], ["HMC", "Honda"]] },
  kr: { region: "KR", tz: "Asia/Seoul", index: "^KS11", money: { symbol: "KRW=X", one: "USD", in: "KRW" }, companies: [["SKHY", "SK hynix"], ["KB", "KB Financial"], ["SHG", "Shinhan"], ["PKX", "POSCO"], ["SKM", "SK Telecom"]] },
  cn: { region: "CN", tz: "Asia/Shanghai", index: "000001.SS", money: { symbol: "CNY=X", one: "USD", in: "CNY" }, companies: [["BABA", "Alibaba"], ["PDD", "PDD"], ["JD", "JD.com"], ["NTES", "NetEase"], ["BIDU", "Baidu"]] },
  hk: { region: "HK", tz: "Asia/Hong_Kong", index: "^HSI", money: { symbol: "HKD=X", one: "USD", in: "HKD" }, companies: [["HSBC", "HSBC"], ["PUK", "Prudential"], ["BABA", "Alibaba"], ["JD", "JD.com"], ["NTES", "NetEase"]] },
  de: { region: "DE", tz: "Europe/Berlin", index: "^GDAXI", money: { symbol: "EURUSD=X", one: "EUR", in: "USD" }, companies: [["SAP", "SAP"], ["DB", "Deutsche Bank"], ["BNTX", "BioNTech"], ["FMS", "Fresenius Medical Care"], ["BIRK", "Birkenstock"]] },
  fr: { region: "FR", tz: "Europe/Paris", index: "^FCHI", money: { symbol: "EURUSD=X", one: "EUR", in: "USD" }, companies: [["TTE", "TotalEnergies"], ["SNY", "Sanofi"], ["STLA", "Stellantis"], ["CRTO", "Criteo"]] },
  es: { region: "ES", tz: "Europe/Madrid", index: "^IBEX", money: { symbol: "EURUSD=X", one: "EUR", in: "USD" }, companies: [["SAN", "Santander"], ["BBVA", "BBVA"], ["FER", "Ferrovial"], ["GRFS", "Grifols"]] },
  gb: { region: "GB", tz: "Europe/London", index: "^FTSE", money: { symbol: "GBPUSD=X", one: "GBP", in: "USD" }, companies: [["AZN", "AstraZeneca"], ["SHEL", "Shell"], ["HSBC", "HSBC"], ["UL", "Unilever"], ["BP", "BP"]] },
  in: { region: "IN", tz: "Asia/Kolkata", index: "^NSEI", companies: [["HDB", "HDFC Bank"], ["IBN", "ICICI Bank"], ["INFY", "Infosys"], ["WIT", "Wipro"], ["RDY", "Dr. Reddy's"]] },
};

/** Markets that have a tab of their own here, with far more than the block. */
export const TAB_OF: Partial<Record<HomeId, "vn" | "us">> = { vn: "vn", us: "us" };

/** The market's name in a language. The browser knows them all; only Hong Kong's long form ("SAR China") is not what people say. */
export const marketName = (id: HomeId, lang: string): string => nameFmt([lang], { type: "region", style: id === "hk" ? "short" : "long" }).of(HOME_MARKETS[id].region) ?? HOME_MARKETS[id].region;

/** What people at home call them, where that is not the English name. */
const LOCAL: Record<string, Record<string, string>> = {
  ja: { "^N225": "日経平均株価", TM: "トヨタ", SONY: "ソニー", MUFG: "三菱UFJ", SMFG: "三井住友FG", HMC: "ホンダ" },
  ko: { "^KS11": "코스피", SKHY: "SK하이닉스", KB: "KB금융", SHG: "신한지주", PKX: "포스코홀딩스", SKM: "SK텔레콤" },
  zh: { "000001.SS": "上证指数", "^HSI": "恒生指数", BABA: "阿里巴巴", PDD: "拼多多", JD: "京东", NTES: "网易", BIDU: "百度", HSBC: "汇丰控股", PUK: "保诚" },
};
export const localName = (symbol: string, english: string, lang: string): string => LOCAL[lang]?.[symbol] ?? english;
/** All of them, for the search. */
export const localNames = (symbol: string): string[] => Object.values(LOCAL).flatMap((l) => l[symbol] ?? []);

const ZONES: Record<string, HomeId> = {
  "Asia/Ho_Chi_Minh": "vn", "Asia/Saigon": "vn", "Asia/Tokyo": "jp", "Asia/Seoul": "kr", "Asia/Hong_Kong": "hk", "Asia/Macau": "hk",
  "Asia/Shanghai": "cn", "Asia/Chongqing": "cn", "Asia/Harbin": "cn", "Asia/Urumqi": "cn", "Asia/Kolkata": "in", "Asia/Calcutta": "in",
  "Europe/Berlin": "de", "Europe/Busingen": "de", "Europe/Paris": "fr", "Europe/London": "gb", "Europe/Belfast": "gb",
  "Europe/Madrid": "es", "Africa/Ceuta": "es", "Atlantic/Canary": "es",
};
const US_ZONE = /^(US\/|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Indiana\/|Indianapolis|Kentucky\/|Louisville|North_Dakota\/)|Pacific\/Honolulu)/;

/**
 * The first guess, always shown as one. Japanese, Korean and Vietnamese are read by people of one market, wherever they
 * live now; the other languages belong to many countries, so the time zone speaks first. Nobody outside Spain or France is
 * told that their home is there because of a language.
 */
export function guessHome(lang: string, tz: string): HomeId {
  if (lang === "ja") return "jp";
  if (lang === "ko") return "kr";
  if (lang === "vi") return "vn";
  if (US_ZONE.test(tz)) return "us";
  const here = ZONES[tz];
  if (here) return here;
  if (lang === "de") return "de";
  if (lang === "zh") return /^Asia\/(Taipei|Singapore|Kuala_Lumpur)$/.test(tz) ? "hk" : /^America\//.test(tz) ? "us" : "cn";
  if (lang === "fr" && /^Europe\//.test(tz)) return "fr";
  if (lang === "es" && /^Europe\//.test(tz)) return "es";
  return "us";
}
