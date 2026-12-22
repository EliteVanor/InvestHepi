/**
 * V_36: where to check a firm, per country: the authority's own pages and numbers. Every address and number was
 * found on the authority's own domain on LISTED_ON (docs/dev-notes/HANDOFF.md, V_36, says how). A number we could
 * not find there is left out. Names are written as the authority writes them.
 */
import type { LangCode } from "../languages";

export const LISTED_ON = "2026-12-22";
export type Kind = "check" | "warn" | "report";
export interface Office {
  /** ISO country code: its name comes from the browser's own list (Intl.DisplayNames). */
  region: string;
  links: { kind: Kind; who: string; url: string }[];
  calls: { who: string; number: string }[];
}

export const OFFICES: Office[] = [
  {
    region: "VN",
    links: [
      { kind: "check", who: "Ủy ban Chứng khoán Nhà nước (SSC)", url: "https://ssc.gov.vn" },
      { kind: "warn", who: "Tín nhiệm mạng (NCSC)", url: "https://tinnhiemmang.vn/website-lua-dao" },
    ],
    calls: [],
  },
  {
    region: "US",
    links: [
      { kind: "check", who: "SEC, Investor.gov", url: "https://www.investor.gov/introduction-investing/getting-started/working-investment-professional/check-out-your-investment-professional" },
      { kind: "warn", who: "SEC, public alerts", url: "https://www.sec.gov/enforcement-litigation/public-alerts-unregistered-soliciting-entities" },
      { kind: "report", who: "FBI, Internet Crime Complaint Center", url: "https://www.ic3.gov" },
    ],
    calls: [],
  },
  {
    region: "GB",
    links: [
      { kind: "check", who: "FCA, Financial Services Register", url: "https://register.fca.org.uk" },
      { kind: "warn", who: "FCA, Warning List", url: "https://www.fca.org.uk/scamsmart/warning-list" },
    ],
    calls: [
      { who: "FCA", number: "0800 111 6768" },
      { who: "Report Fraud", number: "0300 123 2040" },
    ],
  },
  {
    region: "JP",
    links: [
      { kind: "check", who: "金融庁", url: "https://www.fsa.go.jp/menkyo/menkyo.html" },
      { kind: "warn", who: "金融庁", url: "https://www.fsa.go.jp/ordinary/chuui/mutouroku.html" },
    ],
    calls: [
      { who: "消費者ホットライン", number: "188" },
      { who: "警察相談専用電話", number: "#9110" },
      { who: "金融庁 詐欺的な投資に関する相談ダイヤル", number: "0570-050588" },
    ],
  },
  {
    region: "KR",
    links: [
      { kind: "check", who: "금융감독원 파인", url: "https://fine.fss.or.kr/fine/main/main.do" },
      { kind: "report", who: "금융감독원 제보·신고", url: "https://www.fss.or.kr/fss/main/contents.do?menuNo=200901" },
    ],
    calls: [
      { who: "금융감독원", number: "1332" },
      { who: "경찰", number: "112" },
    ],
  },
  {
    region: "CN",
    links: [{ kind: "check", who: "中国证监会", url: "https://www.csrc.gov.cn/csrc/c101860/c1022458/content.shtml" }],
    calls: [{ who: "中国证监会热线", number: "12386" }],
  },
  {
    region: "TW",
    links: [{ kind: "check", who: "金融監督管理委員會證券期貨局", url: "https://www.sfb.gov.tw" }],
    calls: [{ who: "反詐騙專線", number: "165" }],
  },
  {
    region: "HK",
    links: [{ kind: "warn", who: "SFC", url: "https://www.sfc.hk/en/alert_list" }],
    calls: [],
  },
  {
    region: "SG",
    links: [
      { kind: "check", who: "MAS", url: "https://www.mas.gov.sg/directories" },
      { kind: "warn", who: "MAS, Investor Alert List", url: "https://www.mas.gov.sg/ial" },
    ],
    calls: [{ who: "ScamShield", number: "1799" }],
  },
  {
    region: "DE",
    links: [
      { kind: "check", who: "BaFin, Unternehmensdatenbank", url: "https://portal.mvp.bafin.de/database/InstInfo/" },
      { kind: "warn", who: "BaFin", url: "https://www.bafin.de/DE/verbraucherinnen-verbraucher/news-warnungen/news-warnungen_node.html" },
    ],
    calls: [{ who: "BaFin", number: "0800 2 100 500" }],
  },
  {
    region: "FR",
    links: [
      { kind: "check", who: "REGAFI (ACPR)", url: "https://www.regafi.fr" },
      { kind: "warn", who: "AMF, listes noires", url: "https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-noires-et-mises-en-garde" },
      { kind: "report", who: "AMF", url: "https://protectepargne.amf-france.org/verifier/signaler-une-fraude-lamf" },
    ],
    calls: [{ who: "AMF Épargne Info Service", number: "01 53 45 62 00" }],
  },
  {
    region: "ES",
    links: [
      { kind: "check", who: "CNMV", url: "https://www.cnmv.es/portal/Consultas/BusquedaPorEntidad" },
      { kind: "warn", who: "CNMV", url: "https://www.cnmv.es/portal/Advertencias" },
    ],
    calls: [{ who: "CNMV", number: "900 535 015" }],
  },
  {
    region: "MX",
    links: [{ kind: "check", who: "CONDUSEF, SIPRES", url: "https://www.condusef.gob.mx" }],
    calls: [],
  },
];

/** Warnings of many countries' regulators in one search (IOSCO). */
export const WORLD = { who: "IOSCO, I-SCAN", url: "https://www.iosco.org/i-scan/" } as const;

const FIRST: Record<LangCode, string[]> = { en: ["US", "GB"], vi: ["VN"], zh: ["CN", "TW", "HK", "SG"], ja: ["JP"], ko: ["KR"], es: ["ES", "MX"], fr: ["FR"], de: ["DE"] };
/** The countries where a language's readers most likely live, then all the others in the list's order. */
export function officesFor(lang: LangCode): { first: Office[]; rest: Office[] } {
  const f = FIRST[lang];
  return { first: f.map((r) => OFFICES.find((o) => o.region === r)!), rest: OFFICES.filter((o) => !f.includes(o.region)) };
}
/** "www.fca.org.uk": the part of the address that has to be right. The page behind it can move; a fake list cannot have this name. */
export const shownAddress = (url: string) => new URL(url).hostname;
