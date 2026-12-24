/**
 * V_44: companies and markets by name for the one search: our own lists (every Vietnamese listing, the large US companies, the markets
 * we show, what Japanese, Korean and Chinese readers call them) together with what `searchTickers` gets from outside. Server only.
 */
import { symName } from "@/components/labels";
import { inTime } from "../day-parts";
import { localNames } from "../home-markets";
import { makeT } from "../i18n";
import type { LangCode } from "../languages";
import { searchTickers, yahooOnly, type SearchHit } from "../search";
import { US_COMPANIES } from "../stock/us-companies";
import { SYMBOL_LABELS } from "../symbols";
import { ALIASES } from "../tickers";
import { BIG_VN, type VnListing } from "../vnlist";
import { FAR_NAMES } from "./names";
import { EXACT, farthest, foldText, lettersOff, NAMED, namesOf, OFF_BY_ONE, oneOff, scoreNames } from "./text";

interface Known {
  hit: SearchHit;
  code: string;
  names: string[];
  big: boolean;
}
export interface Scored {
  hit: SearchHit;
  score: number;
  /** Only its code is what was typed, not its name. */
  byCode: boolean;
}

/** Outside sources get this long; our own lists answer without them. */
const OUTSIDE_MS = 3500;
const codeOf = (s: string) => foldText(s.replace(/\.VN$/, ""));

let base: { of: VnListing[]; list: Known[] } | null = null;
function known(vn: VnListing[]): Known[] {
  if (base?.of === vn) return base.list;
  const out = new Map<string, Known>();
  const add = (hit: SearchHit, big: boolean, ...names: (string | undefined)[]) => {
    const had = out.get(hit.symbol);
    const all = namesOf(hit.name, hit.sub, ...names, ...(FAR_NAMES.get(hit.symbol) ?? []));
    if (had) had.names = [...new Set([...had.names, ...all])];
    else if (!yahooOnly(hit.symbol)) out.set(hit.symbol, { hit, code: codeOf(hit.symbol), names: all, big });
  };
  for (const [symbol, name] of Object.entries(SYMBOL_LABELS)) add({ symbol, name, type: symbol.startsWith("^") || symbol === "000001.SS" ? "INDEX" : undefined, region: symbol.endsWith(".VN") ? "vn" : "intl" }, true, ...localNames(symbol));
  for (const c of US_COMPANIES.values()) add({ symbol: c.symbol, name: c.name, type: "EQUITY", ...(c.floor ? { exchange: c.floor } : {}), region: "intl" }, true, ...(ALIASES[c.symbol] ?? []), ...localNames(c.symbol));
  const big = new Set(BIG_VN);
  for (const l of vn) add({ symbol: `${l.code}.VN`, name: l.short, ...(l.name !== l.short ? { sub: l.name } : l.nameEn ? { sub: l.nameEn } : {}), exchange: l.floor, type: l.type === "ETF" ? "ETF" : "EQUITY", region: "vn" }, big.has(`${l.code}.VN`), l.nameEn);
  base = { of: vn, list: [...out.values()] };
  return base.list;
}

export async function findCompanies(q: string, folded: string, lang: LangCode, vn: VnListing[]): Promise<{ rows: Scored[]; near: Scored[]; total: number }> {
  const list = known(vn);
  const t = makeT(lang);
  const outside = (await inTime(searchTickers(q, { lang }), OUTSIDE_MS)) ?? [];
  const homeFirst = lang === "vi" || /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(q) ? 4 : 0;
  const bonus = (h: SearchHit, big: boolean) => (big ? 3 : 0) + (h.region === "vn" ? homeFirst : 0);
  const out = new Map<string, Scored>();
  for (const k of list) {
    const label = SYMBOL_LABELS[k.hit.symbol] ? foldText(symName(t, k.hit.symbol)) : "";
    const byName = scoreNames(label ? [label, ...k.names] : k.names, folded);
    const code = scoreNames([k.code, foldText(k.hit.symbol)], folded);
    const score = Math.max(byName, code >= 78 ? code : 0);
    if (score) out.set(k.hit.symbol, { hit: k.hit, score: score + bonus(k.hit, k.big), byCode: code >= EXACT && byName < 95 });
  }
  // What only an outside source knows, or knows by another name ("facebook" gives META): in its own order, under our exact ones.
  outside.forEach((hit, i) => {
    const had = out.get(hit.symbol);
    const code = scoreNames([codeOf(hit.symbol)], folded);
    const own = scoreNames(namesOf(hit.name, hit.sub), folded);
    const score = Math.max(own, code >= 78 ? code : 0, NAMED - 8 - i) + bonus(hit, false);
    if (!had) out.set(hit.symbol, { hit, score, byCode: code >= EXACT && own < 95 });
    else out.set(hit.symbol, { ...had, hit: { ...hit, ...had.hit, exchange: had.hit.exchange ?? hit.exchange, type: had.hit.type ?? hit.type } });
  });
  const rows = [...out.values()].sort((a, b) => b.score - a.score);
  // One wrong letter, only when nothing has this name.
  const near = rows.some((r) => r.score >= NAMED) ? [] : list.filter((k) => oneOff(k.names, folded)).map((k) => ({ hit: k.hit, score: OFF_BY_ONE + bonus(k.hit, k.big), byCode: false })).sort((a, b) => b.score - a.score);
  return { rows, near, total: list.length };
}

/** The large companies and markets with the closest names, for "nothing found". */
export function closestCompanies(folded: string, vn: VnListing[]): { hit: SearchHit; off: number }[] {
  const most = farthest(folded);
  return known(vn)
    .filter((k) => k.big)
    .map((k) => ({ hit: k.hit, off: Math.min(...k.names.map((n) => lettersOff(n, folded, most))) }))
    .filter((x) => x.off <= most)
    .sort((a, b) => a.off - b.off);
}
