/**
 * An install with one owner can give friends a password for reading (VIEWER_PASSWORD). The owner's briefing also prices what the owner holds:
 * a guest gets it without the tickers that are only there for that. Every route that hands out a briefing goes through here.
 */
import { BENCHMARKS } from "./config";
import { loadInterests } from "./interests";
import type { Digest } from "./types";

export async function withoutHoldings(d: Digest): Promise<Digest> {
  const shown = new Set([...BENCHMARKS, ...(await loadInterests()).flatMap((i) => i.tickers)]);
  return {
    ...d,
    quotes: d.quotes.filter((q) => shown.has(q.symbol)),
    ...(d.technicals ? { technicals: Object.fromEntries(Object.entries(d.technicals).filter(([s]) => shown.has(s))) } : {}),
  };
}
