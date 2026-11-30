/**
 * The sector heatmap and the mood gauge's live breadth (browser-safe). Before the US open the current
 * quotes carry the last finished session's move, so the card names that session; a tile with no
 * current quote falls back to the briefing's number and is marked `old`.
 */
import type { MoodGauge } from "./mood";
import { moodLabel } from "./mood";
import type { CurrentQuote } from "./quote-view";
import type { Quote } from "./types";

export const SECTOR_SYMBOLS = ["XLK", "SMH", "XLC", "XLY", "XLF", "XLI", "XLV", "XLE", "XLB", "XLP", "XLU", "XLRE"] as const;

export interface HeatTile {
  sym: string;
  pct: number;
  /** From the briefing, not a current quote: possibly hours old. */
  old: boolean;
}

/** One tile per sector: the current quote's day change, else the briefing's (marked old). Sorted by move. */
export function heatTiles(live: Map<string, CurrentQuote>, sectors: Quote[] | undefined, symbols: readonly string[] = SECTOR_SYMBOLS): HeatTile[] {
  const tiles: HeatTile[] = [];
  for (const sym of symbols) {
    const l = live.get(sym)?.changePct;
    if (l != null && Number.isFinite(l)) tiles.push({ sym, pct: l, old: false });
    else {
      const d = sectors?.find((x) => x.symbol === sym)?.changePct;
      if (d != null && Number.isFinite(d)) tiles.push({ sym, pct: d, old: true });
    }
  }
  return tiles.sort((a, b) => b.pct - a.pct);
}

/**
 * The session the tiles show when it isn't today's live one: the latest `session` date when no sector
 * quote is trading or in after hours (before the open, weekends, holidays). Undefined while trading.
 */
export function heatSession(live: Map<string, CurrentQuote>): string | undefined {
  const qs = [...live.values()].filter((q) => (SECTOR_SYMBOLS as readonly string[]).includes(q.symbol));
  if (!qs.length || qs.some((q) => q.state === "open" || q.state === "after" || q.state === "break")) return undefined;
  return qs.map((q) => q.session).filter(Boolean).sort().at(-1);
}

/**
 * The gauge with its breadth part's "rising today" share taken from current sector moves. The other
 * parts (125-day trend, RSI, VIX, stocks vs gold) are multi-day and stay as the briefing computed them.
 */
export function liveMood(gauge: MoodGauge | undefined, live: Map<string, CurrentQuote>): MoodGauge | undefined {
  if (!gauge) return gauge;
  const moves = SECTOR_SYMBOLS.map((s) => live.get(s)?.changePct).filter((x): x is number => x != null && Number.isFinite(x));
  const i = gauge.parts.findIndex((p) => p.key === "breadth");
  if (i < 0 || moves.length < 6) return gauge;
  const part = gauge.parts[i];
  const m = /^(\d+)\/(\d+) up$/.exec(part.detail);
  const oldToday = part.upToday ?? (m ? Number(m[1]) / Number(m[2]) : undefined);
  const up5 = part.up5 ?? (oldToday != null ? Math.max(0, Math.min(1, (2 * part.score) / 100 - oldToday)) : undefined);
  if (up5 == null) return gauge;
  const upToday = moves.filter((x) => x > 0).length / moves.length;
  const breadth = { ...part, score: Math.round(((upToday + up5) / 2) * 100), detail: `${moves.filter((x) => x > 0).length}/${moves.length} up`, upToday, up5 };
  const parts = gauge.parts.map((p, j) => (j === i ? breadth : p));
  const score = Math.round(parts.reduce((a, p) => a + p.score, 0) / parts.length);
  return { score, label: moodLabel(score), parts };
}
