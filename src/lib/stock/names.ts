/**
 * V_39: whether a headline is about a company, for its own page. Stricter than `mentionsIn` where the names are everyday words: a
 * page that lists news about targets and visas under Target and Visa would mislead. Pure, no I/O.
 */
import { fold, mentionsIn } from "../mentions";
import { bigVnName } from "../vnlist";
import type { Who } from "./who";

/** Names of US companies that are also everyday words, places or other companies: only their code counts. */
const EVERYDAY = new Set(
  (
    "Ball|Block|Booking|Carlisle|Carnival|Carrier|Celsius|Coherent|Crane|Crown|Dover|Dow|Elastic|Equitable|Everest|Extra Space|Ferguson|Flex|Gen|Global Payments|Grab|HP|Mosaic|Nasdaq|Parsons|Pool|" +
    "Principal|Progressive|Prudential|Public Storage|Reliance|Rollins|Sea|Snowflake|Strategy|Tapestry|Target|Toast|Toro|Travelers|Unity|Ventas|Vertex|Visa|Waters|Woodward|Zoom|Ally|American Water|Best Buy"
  ).split("|"),
);
/** People and places that carry a company's name. */
const NOT_IT = /\b(amazon (rain|basin|river|jungle|forest|tribe)\w*|(harrison|gerald|betty|rob|doug|tom|glenn) ford|ford's theat\w+|jd vance|j\.d\. vance|tim apple|apple (pie|juice|cider|orchard)s?)\b/gi;
const LEGAL = /[,.]?\s+(corp(oration)?|inc|ltd|limited|plc|co|company|holdings?|group|sa|ag|nv|se)\.?$/i;
const LETTER = /[\p{L}\d]/u;

/** As it is written, as whole words: "Shell" is the company, "shell" is not. */
function written(title: string, name: string): boolean {
  for (let i = title.indexOf(name); i >= 0; i = title.indexOf(name, i + 1)) if (!LETTER.test(title.charAt(i - 1)) && !LETTER.test(title.charAt(i + name.length))) return true;
  return false;
}

/** The names a headline would use, besides the code and the names every screen knows (`mentionsIn`). `exact`: only as written. */
export function namesFor(who: Pick<Who, "symbol" | "name" | "kind">): { exact: string[]; loose: string[] } {
  if (who.kind === "market") return { exact: [], loose: [] };
  if (who.symbol.endsWith(".VN")) {
    const big = bigVnName(who.symbol.slice(0, -3));
    // Most short names in the listing are everyday syllables ("Trang", "Thiết bị", "Miền Đông"): a long one or an invented word is safe.
    const long = who.name.split(/\s+/).length >= 3 && fold(who.name).length >= 10;
    const own = /^[A-Z][A-Za-z]{5,}$/.test(who.name);
    return { exact: own && who.name !== big ? [who.name] : [], loose: [...(big ? [big] : []), ...(long ? [who.name] : [])] };
  }
  let short = who.name;
  while (LEGAL.test(short)) short = short.replace(LEGAL, "");
  const names = short.replace(/\)/g, "").split(" (").map((n) => n.trim());
  return { exact: names.filter((n) => n.length >= 2 && !EVERYDAY.has(n) && n.toUpperCase() !== who.symbol), loose: [] };
}

export function namesCompany(headline: string, who: Pick<Who, "symbol" | "name" | "kind">, names = namesFor(who)): boolean {
  const title = headline.replace(NOT_IT, " ");
  return mentionsIn(title, who.symbol, names.loose) || names.exact.some((n) => written(title, n));
}
