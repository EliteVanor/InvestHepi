/**
 * V_38: which market is home for a reader. Pure and small, because the first screen reads it (the account keeps the
 * choice too); everything else about the markets is in home-markets.ts and home-day.ts.
 */
export const HOME_IDS = ["vn", "us", "jp", "kr", "cn", "hk", "de", "fr", "es", "gb", "in"] as const;
export type HomeId = (typeof HOME_IDS)[number];
/** What a reader can choose: a market, or none (no block). */
export type HomeChoice = HomeId | "none";
export const HOME_KEY = "ih-home";
export const isHomeId = (v: unknown): v is HomeId => (HOME_IDS as readonly unknown[]).includes(v);
export const isHomeChoice = (v: unknown): v is HomeChoice => v === "none" || isHomeId(v);
