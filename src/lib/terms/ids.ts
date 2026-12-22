/**
 * V_34: the built-in glossary. This file is the list: every term's address (`/learn/<id>`), its theme, the terms
 * worth reading next, and the slugs the AI's own concept labels use for it, so a built-in text always wins over an
 * AI one. The words live in one file per language (`en.ts` ...), each loaded on its own (`load.ts` in the browser,
 * `all.ts` on the server). `scripts/v19/terms.ts` fails when a language misses a term.
 */
export const THEMES = ["basics", "moves", "company", "economy", "rates", "vietnam", "saving"] as const;
export type Theme = (typeof THEMES)[number];

interface Meta {
  theme: Theme;
  /** Terms to read next. */
  see: readonly string[];
  /** Other English and Vietnamese slugs (`conceptSlug`) for the same idea; the id itself always counts. */
  slugs?: readonly string[];
}

const META = {
  "stock": { theme: "basics", see: ["index", "dividend", "market-cap"], slugs: ["stocks", "share", "shares", "equity", "equities", "co-phieu"] },
  "index": { theme: "basics", see: ["etf", "vn-index", "stock"], slugs: ["stock-index", "stock-market-index", "market-index", "chi-so-chung-khoan", "chi-so"] },
  "bond": { theme: "basics", see: ["bond-yield", "default", "interest-rate"], slugs: ["bonds", "government-bond", "corporate-bond", "treasury-bond", "treasuries", "trai-phieu", "trai-phieu-chinh-phu", "trai-phieu-doanh-nghiep"] },
  "fund": { theme: "basics", see: ["etf", "diversification", "portfolio"], slugs: ["mutual-fund", "investment-fund", "quy-dau-tu", "quy-mo"] },
  "etf": { theme: "basics", see: ["index", "fund", "diversification"], slugs: ["etfs", "exchange-traded-fund", "quy-etf"] },
  "commodity": { theme: "basics", see: ["futures", "safe-haven", "inflation"], slugs: ["commodities", "hang-hoa", "hang-hoa-co-ban"] },
  "futures": { theme: "basics", see: ["commodity", "margin", "index"], slugs: ["futures-contract", "hop-dong-tuong-lai"] },
  "stock-exchange": { theme: "basics", see: ["ipo", "price-limit", "stock"], slugs: ["exchange", "so-giao-dich-chung-khoan", "san-chung-khoan"] },
  "portfolio": { theme: "basics", see: ["diversification", "fund", "monthly-investing"], slugs: ["investment-portfolio", "danh-muc-dau-tu"] },

  "bull-market": { theme: "moves", see: ["bear-market", "rally", "correction"], slugs: ["bull-run", "thi-truong-gia-len", "thi-truong-bo"] },
  "bear-market": { theme: "moves", see: ["bull-market", "correction", "recession"], slugs: ["thi-truong-gia-xuong", "thi-truong-gau"] },
  "correction": { theme: "moves", see: ["bear-market", "volatility", "profit-taking"], slugs: ["market-correction", "nhip-dieu-chinh", "dieu-chinh"] },
  "rally": { theme: "moves", see: ["bull-market", "profit-taking", "trading-volume"], slugs: ["market-rally", "nhip-tang", "dot-tang-gia"] },
  "volatility": { theme: "moves", see: ["correction", "diversification", "margin"], slugs: ["market-volatility", "vix", "do-bien-dong", "bien-dong"] },
  "trading-volume": { theme: "moves", see: ["liquidity", "market-breadth", "rally"], slugs: ["volume", "turnover", "khoi-luong-giao-dich", "gia-tri-giao-dich"] },
  "liquidity": { theme: "moves", see: ["trading-volume", "stock", "price-limit"], slugs: ["market-liquidity", "thanh-khoan"] },
  "market-breadth": { theme: "moves", see: ["index", "market-cap", "rally"], slugs: ["breadth", "do-rong-thi-truong"] },
  "moving-average": { theme: "moves", see: ["rally", "correction", "volatility"], slugs: ["moving-averages", "duong-trung-binh-dong", "duong-trung-binh"] },
  "profit-taking": { theme: "moves", see: ["rally", "correction", "trading-volume"], slugs: ["chot-loi", "ap-luc-chot-loi"] },
  "short-selling": { theme: "moves", see: ["margin", "rally", "volatility"], slugs: ["short-sale", "short-squeeze", "ban-khong", "ban-khong-chung-khoan"] },
  "margin": { theme: "moves", see: ["volatility", "futures", "interest-rate"], slugs: ["margin-lending", "margin-loan", "margin-debt", "margin-call", "leverage", "vay-ky-quy", "ky-quy", "don-bay"] },

  "revenue": { theme: "company", see: ["earnings", "guidance", "exchange-rate"], slugs: ["revenues", "sales", "doanh-thu"] },
  "earnings": { theme: "company", see: ["revenue", "pe-ratio", "guidance"], slugs: ["profit", "profits", "earnings-report", "earnings-season", "loi-nhuan", "ket-qua-kinh-doanh"] },
  "guidance": { theme: "company", see: ["earnings", "revenue", "stock"], slugs: ["earnings-guidance", "outlook", "ke-hoach-kinh-doanh"] },
  "dividend": { theme: "company", see: ["earnings", "buyback", "compound-growth"], slugs: ["dividends", "dividend-yield", "co-tuc"] },
  "buyback": { theme: "company", see: ["dividend", "stock", "earnings"], slugs: ["share-buyback", "stock-buyback", "mua-lai-co-phieu", "co-phieu-quy"] },
  "market-cap": { theme: "company", see: ["index", "stock", "pe-ratio"], slugs: ["market-capitalization", "market-value", "von-hoa", "von-hoa-thi-truong"] },
  "pe-ratio": { theme: "company", see: ["earnings", "market-cap", "guidance"], slugs: ["p-e", "p-e-ratio", "price-to-earnings", "price-to-earnings-ratio", "valuation", "dinh-gia", "he-so-p-e"] },
  "stock-split": { theme: "company", see: ["market-cap", "stock", "liquidity"], slugs: ["share-split", "chia-tach-co-phieu"] },
  "ipo": { theme: "company", see: ["stock-exchange", "stock", "market-cap"], slugs: ["ipos", "initial-public-offering", "chao-ban-lan-dau-ra-cong-chung"] },
  "merger": { theme: "company", see: ["market-cap", "earnings", "stock"], slugs: ["mergers", "acquisition", "takeover", "merger-and-acquisition", "m-a", "sap-nhap", "mua-ban-va-sap-nhap"] },

  "inflation": { theme: "economy", see: ["cpi", "interest-rate", "central-bank"], slugs: ["inflation-rate", "core-inflation", "lam-phat", "lam-phat-loi"] },
  "cpi": { theme: "economy", see: ["inflation", "interest-rate", "jobs-report"], slugs: ["consumer-price-index", "chi-so-gia-tieu-dung"] },
  "gdp": { theme: "economy", see: ["recession", "budget-deficit", "pmi"], slugs: ["gross-domestic-product", "gdp-growth", "tong-san-pham-quoc-noi", "tang-truong-gdp"] },
  "recession": { theme: "economy", see: ["gdp", "jobs-report", "bear-market"], slugs: ["economic-recession", "suy-thoai", "suy-thoai-kinh-te"] },
  "jobs-report": { theme: "economy", see: ["federal-reserve", "recession", "interest-rate"], slugs: ["nonfarm-payrolls", "payrolls", "unemployment-rate", "bao-cao-viec-lam", "ty-le-that-nghiep"] },
  "pmi": { theme: "economy", see: ["gdp", "recession", "tariff"], slugs: ["purchasing-managers-index", "chi-so-pmi", "chi-so-nha-quan-tri-mua-hang"] },
  "tariff": { theme: "economy", see: ["inflation", "exchange-rate", "pmi"], slugs: ["tariffs", "import-tariff", "import-tax", "thue-quan", "thue-nhap-khau"] },
  "budget-deficit": { theme: "economy", see: ["bond", "gdp", "credit-rating"], slugs: ["fiscal-deficit", "deficit", "tham-hut-ngan-sach", "boi-chi-ngan-sach"] },

  "interest-rate": { theme: "rates", see: ["central-bank", "basis-point", "bond-yield"], slugs: ["interest-rates", "policy-rate", "rate-cut", "rate-hike", "rate-cuts", "rate-hikes", "lai-suat", "lai-suat-dieu-hanh", "giam-lai-suat", "tang-lai-suat"] },
  "central-bank": { theme: "rates", see: ["federal-reserve", "interest-rate", "inflation"], slugs: ["central-banks", "monetary-policy", "ngan-hang-trung-uong", "chinh-sach-tien-te", "ngan-hang-nha-nuoc"] },
  "federal-reserve": { theme: "rates", see: ["central-bank", "interest-rate", "dollar-index"], slugs: ["fed", "the-fed", "fomc", "cuc-du-tru-lien-bang", "cuc-du-tru-lien-bang-my"] },
  "basis-point": { theme: "rates", see: ["interest-rate", "bond-yield", "central-bank"], slugs: ["basis-points", "diem-co-ban"] },
  "bond-yield": { theme: "rates", see: ["bond", "yield-curve", "interest-rate"], slugs: ["bond-yields", "yield", "yields", "treasury-yield", "treasury-yields", "loi-suat", "loi-suat-trai-phieu"] },
  "yield-curve": { theme: "rates", see: ["bond-yield", "recession", "central-bank"], slugs: ["inverted-yield-curve", "duong-cong-loi-suat"] },
  "quantitative-easing": { theme: "rates", see: ["central-bank", "bond", "bond-yield"], slugs: ["qe", "quantitative-tightening", "noi-long-dinh-luong", "that-chat-dinh-luong"] },
  "exchange-rate": { theme: "rates", see: ["dollar-index", "central-bank", "tariff"], slugs: ["exchange-rates", "currency-depreciation", "ty-gia", "ty-gia-hoi-doai"] },
  "dollar-index": { theme: "rates", see: ["exchange-rate", "federal-reserve", "safe-haven"], slugs: ["us-dollar-index", "dxy", "chi-so-dollar", "chi-so-usd", "chi-so-do-la"] },
  "credit-rating": { theme: "rates", see: ["bond", "default", "budget-deficit"], slugs: ["credit-ratings", "sovereign-rating", "xep-hang-tin-nhiem", "xep-hang-tin-dung"] },
  "default": { theme: "rates", see: ["bond", "credit-rating", "diversification"], slugs: ["debt-default", "vo-no"] },

  "vn-index": { theme: "vietnam", see: ["index", "market-cap", "foreign-net-selling"], slugs: ["vnindex", "vn30", "vn30-index", "chi-so-vn-index"] },
  "price-limit": { theme: "vietnam", see: ["stock-exchange", "liquidity", "volatility"], slugs: ["price-limits", "ceiling-price", "floor-price", "gia-tran", "gia-san", "bien-do-dao-dong", "bien-do-gia"] },
  "foreign-net-selling": { theme: "vietnam", see: ["foreign-room", "exchange-rate", "proprietary-trading"], slugs: ["net-foreign-selling", "foreign-net-buying", "foreign-outflows", "khoi-ngoai", "khoi-ngoai-ban-rong", "khoi-ngoai-mua-rong", "ban-rong", "mua-rong"] },
  "foreign-room": { theme: "vietnam", see: ["foreign-net-selling", "market-upgrade", "stock"], slugs: ["foreign-ownership-limit", "room-ngoai", "ty-le-so-huu-nuoc-ngoai"] },
  "proprietary-trading": { theme: "vietnam", see: ["foreign-net-selling", "trading-volume", "liquidity"], slugs: ["prop-trading", "tu-doanh"] },
  "market-upgrade": { theme: "vietnam", see: ["foreign-room", "index", "fund"], slugs: ["emerging-market", "frontier-market", "market-reclassification", "nang-hang-thi-truong", "nang-hang", "thi-truong-moi-noi"] },

  "diversification": { theme: "saving", see: ["portfolio", "etf", "safe-haven"], slugs: ["diversified", "da-dang-hoa", "da-dang-hoa-danh-muc"] },
  "monthly-investing": { theme: "saving", see: ["compound-growth", "etf", "volatility"], slugs: ["dollar-cost-averaging", "savings-plan", "binh-quan-gia", "dau-tu-dinh-ky"] },
  "compound-growth": { theme: "saving", see: ["dividend", "inflation", "monthly-investing"], slugs: ["compound-interest", "compounding", "lai-kep"] },
  "safe-haven": { theme: "saving", see: ["volatility", "bond", "diversification"], slugs: ["safe-haven-asset", "safe-haven-assets", "haven", "tai-san-tru-an", "kenh-tru-an", "tru-an"] },
} as const satisfies Record<string, Meta>;

export type TermId = keyof typeof META;
export const TERM_IDS = Object.keys(META) as TermId[];
type TermMeta = Omit<Meta, "see"> & { see: readonly TermId[] };
export const termMeta = (id: TermId): TermMeta => META[id] as TermMeta;
export const isTermId = (s: string): s is TermId => Object.hasOwn(META, s);

const bySlug = new Map<string, TermId>(TERM_IDS.flatMap((id) => [id, ...(termMeta(id).slugs ?? [])].map((s) => [s, id] as const)));
/** The built-in term behind a concept slug ("lai-suat", "rate-cut" → interest-rate). */
export const termForSlug = (slug: string): TermId | undefined => bySlug.get(slug);

/** One term in one language. */
export interface TermText {
  name: string;
  /** What it is, in everyday words. */
  plain: string;
  /** One example with numbers. The numbers are made up unless it says otherwise. */
  example: string;
  /** How the news writes it (the finder underlines these). */
  forms: readonly string[];
  /** Words too common for the news ("share", "fund"), underlined only in the glossary's own texts. */
  loose?: readonly string[];
}
export interface TermFile {
  terms: Record<TermId, TermText>;
  /** Phrases that hold a form but mean something else: never underlined. */
  stops?: readonly string[];
}
