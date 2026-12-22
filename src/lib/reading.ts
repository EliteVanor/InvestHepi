/**
 * V_37: how much of the day a reader wants. Calm is the big picture and three stories, then an end: no price
 * colors, countdowns, predictions or unread counts. Quick is the usual page with its cards closed, Full the same
 * page with every card open. Pure and browser-safe; the choice lives on the device (`ih-mode`) and in the account.
 */
import { isPercentQuote } from "./symbols";
import type { Quote, SectionId } from "./types";

export const READINGS = ["calm", "quick", "full"] as const;
export type Reading = (typeof READINGS)[number];
export const READING_KEY = "ih-mode";
export const isReading = (v: unknown): v is Reading => (READINGS as readonly unknown[]).includes(v);

/** Stories in Calm. */
export const CALM_STORIES = 3;
/** The stories Calm shows. The one a shared link asks for comes first when it is not among them. */
export function calmStories<S extends { id: string }>(all: S[], asked?: string | null): S[] {
  const top = all.slice(0, CALM_STORIES);
  const one = top.some((s) => s.id === asked) ? undefined : all.find((s) => s.id === asked);
  return one ? [one, ...top.slice(0, CALM_STORIES - 1)] : top;
}

/** The index Calm speaks about, per section: the first one the page has a price for. */
export const CALM_INDEX: Record<SectionId, string[]> = {
  interests: ["^GSPC", "SPY", "^VNINDEX.VN"],
  us: ["^GSPC", "SPY"],
  world: ["^GSPC"],
  vn: ["^VNINDEX.VN"],
};

const MIN_DAYS = 15;

export interface Steady {
  /** Today's move without its sign, in %. */
  move: number;
  /** The size most days stay under, in %, one decimal. */
  usual: number;
  /** Days that stayed within `usual`, of `days` before this session. */
  within: number;
  days: number;
}

/**
 * Is this session an ordinary one? Compared with the sessions before it that the page already has (about a month):
 * the size that three in four of them stayed within. Null when it is not ordinary, or the days are too few to say.
 */
export function steadyMove(q: Quote | undefined): Steady | null {
  if (!q || q.stale || isPercentQuote(q.symbol) || !Number.isFinite(q.changePct)) return null;
  const session = q.session ?? q.history.at(-1)?.[0] ?? "";
  const closes = q.history.filter(([d, c]) => d < session && Number.isFinite(c) && c > 0).map(([, c]) => c);
  // Rounded: 0.5% computed as 0.5000001 is still 0.5%.
  const moves = closes.slice(1).map((c, i) => Number(Math.abs((c / closes[i] - 1) * 100).toFixed(3)));
  if (moves.length < MIN_DAYS) return null;
  const sorted = [...moves].sort((a, b) => a - b);
  const usual = Math.ceil(sorted[Math.ceil(sorted.length * 0.75) - 1] * 10) / 10;
  const move = Math.abs(q.changePct);
  return move <= usual ? { move, usual, within: moves.filter((m) => m <= usual).length, days: moves.length } : null;
}
