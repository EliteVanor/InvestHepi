/** Small formatters the page (browser) and a story's own page (server) share. */
import type { Direction } from "./types";

export const arrow = (d: Direction) => (d === "up" ? "↑" : d === "down" ? "↓" : "→");

/** Never throws: prices come from several free sources and one bad value must not crash the page. */
export function fmtPct(n: number, digits = 2) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "–";
  return `${n >= 0 ? "+" : ""}${n.toFixed(digits)}%`;
}
