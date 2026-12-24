/**
 * Whether a headline names a ticker. Browser-safe (no store, no network): the server adds the Vietnamese
 * listing's short name (`headlineMentions` in movers.ts); the page matches on the code, our label and
 * the aliases (`relatedStories` in stories/view.ts).
 */
import { symLabel } from "./symbols";
import { ALIASES } from "./tickers";

/** Lowercase, strip Vietnamese accents (đ → d), collapse spaces. */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const bareCode = (symbol: string) => symbol.replace(/\.VN$/i, "").replace(/^\^/, "");

/** The label is a place first: a flight to Shanghai is not about its stock index, which counts by its aliases only (V_45). */
const PLACES = new Set(["000001.SS"]);

/** Names a headline would use for a ticker besides its code: our label, the aliases and any `extra` names. */
export function mentionNames(symbol: string, extra: string[] = []): string[] {
  const label = symLabel(symbol);
  const names = [...(label === bareCode(symbol) || PLACES.has(symbol) ? [] : [label]), ...extra, ...(ALIASES[symbol] ?? [])];
  return [...new Set(names.map((n) => fold(n)).filter((n) => n.length >= 2))];
}

/**
 * Codes that are also words or everyday abbreviations: "Stocks fall on ALL fronts" is not about Allstate, "TP HCM" is a city and
 * not the broker HSC, "USD/VND" is not VNDirect (V_39). They, and codes of one letter, count only where the headline writes them
 * as a code: "(NYSE: ALL)", "$ALL", "cổ phiếu HCM", "mã CEO".
 */
const ALSO_WORDS = new Set(
  (
    "ACT AD ADS AGO AI AIR ALL ALLY AM AN API APP AR ARE ARM ASK AT BALL BE BEST BIG BILL BOT BOX BUG CAN CAP CAR CARE CARS CASH CAT CDC CEO CFO CPI CPU COST CTO DAY DE DNA DOC DOCS DOW " +
    "EAR EAT ED EDU EG EL ES ESG ETF EU EV EVER EXE EXP FAST FED FIT FIX FLEX FOR FOUR FUN GAIN GAP GAS GDP GEN GO GOOD GPU GROW HAI HAS HCM HE HEAR HOME HOPE HOT HR ICE ICT IMF IPO IR IT ITA JD HP " +
    "KEY LAND LI LIFE LNG LOVE LOW MA MAIN MAN MAR MAS MOM NATO NDA NET NEW NEXT NICE NOW OIL ON ONE OPEN OR OUT PC PEG PEN PET PH PLAY PLUS PM POOL PR PSA PUMP PVC REAL RF RS RUN SAFE SAM SAVE " +
    "SE SEA SEC SEE SHOP SI SNAP SO STAY SUN TEAM TECH TEL TELL TEN TET THE TIN TRUE TT TV TWO UAE UK UN US USA USD VERY VIP VND WELL WHO WTO YOU"
  ).split(" "),
);
export const LETTER = /[\p{L}\d]/u;
/** What stands before a code that is also a word: "(", "(NYSE: ", "$", "cổ phiếu ", "mã ". */
const AS_CODE = /(\((?:[A-Za-z][A-Za-z .]*:\s*)?|\$|(?:cổ phiếu|mã|mã chứng khoán|mã CK|ticker)\s+)$/iu;

/** Letters that only Vietnamese uses. */
const VIETNAMESE = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

/** A code counts in the capitals it is written with, as a whole word: "ON" can be a code, "on" never is. */
function codeIn(title: string, symbol: string): boolean {
  const code = bareCode(symbol);
  // Two capitals in a Vietnamese headline are a local short form: "Chứng khoán HD" is a broker in Hanoi, not Home Depot (V_39).
  const local = code.length === 2 && !/\.VN$/i.test(symbol) && VIETNAMESE.test(title);
  const word = code.length === 1 || local || ALSO_WORDS.has(code);
  for (let i = title.indexOf(code); i >= 0; i = title.indexOf(code, i + 1)) {
    const before = title.slice(Math.max(0, i - 40), i);
    if (LETTER.test(before.slice(-1)) || LETTER.test(title.charAt(i + code.length))) continue;
    if (!word || AS_CODE.test(before)) return true;
  }
  return false;
}

/**
 * The code as it is written, or one of the names as whole words, a plural or possessive included; accents and capitals ignored in
 * names. Never as a part of a word: "Intel" stood in every headline about artificial intelligence (V_39).
 */
export function mentionsIn(title: string, symbol: string, extra: string[] = []): boolean {
  if (codeIn(title, symbol)) return true;
  const names = mentionNames(symbol, extra);
  if (!names.length) return false;
  const t = ` ${fold(title)} `;
  return names.some((n) => t.includes(` ${n} `) || (n.length > 4 && t.includes(` ${n}s `)));
}
