/** Small formatters the page (browser) and a story's own page (server) share. */
import { numFmt } from "./intl";
import { priceDigits } from "./symbols";
import type { Direction } from "./types";

export const arrow = (d: Direction) => (d === "up" ? "↑" : d === "down" ? "↓" : "→");

/** Never throws: prices come from several free sources and one bad value must not crash the page. */
export function fmtPct(n: number, digits = 2) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "–";
  const s = n.toFixed(digits);
  return Number(s) === 0 ? `${s.replace("-", "")}%` : `${n > 0 ? "+" : ""}${s}%`; // the yen on a flat day was "-0.00%" (V_60)
}

/** The color of a move, as `fmtPct` writes it: what is shown as 0.00% did not rise, so it is gray, not green (V_63: 24 places said "zero or more is up"). Not `flat`: that is the orange of a call, too near the red of a fall. */
export const moveTone = (n: number | null | undefined, digits = 2): "up" | "down" | "still" => (n == null || !Number.isFinite(n) || Number(n.toFixed(digits)) === 0 ? "still" : n > 0 ? "up" : "down");

/** A price's change in its own units, signed: a pair of currencies keeps its four decimals ("-0.0031" was "-0.00" beside -0.29%, V_60), and nothing has no sign. */
export function fmtChange(change: number, symbol: string, price: number): string {
  const whole = Math.abs(change) >= 1000 || (Number.isInteger(change) && Number.isInteger(price) && price >= 1000);
  const digits = whole ? 0 : priceDigits(symbol, price) ?? 2;
  const s = numFmt("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(change);
  return /[1-9]/.test(s) ? `${change > 0 ? "+" : ""}${s}` : s.replace("-", "");
}
