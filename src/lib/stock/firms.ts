/**
 * V_39: the companies a headline names, for the links under it. The largest Vietnamese companies and the US table: enough for almost
 * every headline that names one, and names that cannot be mistaken. Server only (it holds the whole table).
 */
import { bigVnName, BIG_VN } from "../vnlist";
import type { NewsItem } from "../types";
import { namesCompany, namesFor } from "./names";
import { US_COMPANIES } from "./us-companies";

const MOST = 2;
type Firm = { symbol: string; name: string; kind: "company" };
let table: { firm: Firm; names: ReturnType<typeof namesFor> }[] | null = null;
const all = () =>
  (table ??= [
    ...BIG_VN.filter((s) => !/^(E1|FUE)/.test(s)).map((symbol): Firm => ({ symbol, name: bigVnName(symbol.slice(0, -3))!, kind: "company" })),
    ...[...US_COMPANIES].map(([symbol, c]): Firm => ({ symbol, name: c.name.split(" (")[0], kind: "company" })),
  ].map((firm) => ({ firm, names: namesFor(firm) })));

/** A headline says the same all day: looked through once an instance. */
const seen = new Map<string, [string, string][]>();
const KEEP = 1000;

/** `[symbol, name]` of the companies a headline names, at most two. */
export function firmsIn(title: string): [string, string][] {
  const had = seen.get(title);
  if (had) return had;
  const out: [string, string][] = [];
  for (const { firm, names } of all()) {
    // HDB is HDBank in Hanoi and HDFC Bank in New York: the Vietnamese one stands first in the table.
    if (out.some(([s]) => s.replace(".VN", "") === firm.symbol)) continue;
    if (namesCompany(title, firm, names)) out.push([firm.symbol, firm.name]);
    if (out.length === MOST) break;
  }
  seen.set(title, out);
  if (seen.size > KEEP) seen.delete(seen.keys().next().value!);
  return out;
}

export const withFirms = (items: NewsItem[]): NewsItem[] =>
  items.map((n) => {
    const firms = firmsIn(n.titleOrig ?? n.title);
    return firms.length ? { ...n, firms } : n;
  });
