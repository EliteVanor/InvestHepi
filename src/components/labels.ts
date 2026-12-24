/**
 * Labels that reach the page as English data (market group names, macro names; calendar titles and mood
 * details: calendar-labels.ts, which the first screen does not need) mapped to the reader's language. Anything unknown is shown as it came: proper names
 * (S&P 500, VN-Index, tickers) and the user's own interest names need no translation.
 */
import type { MsgKey, T } from "@/lib/i18n/core";
import { symLabel } from "@/lib/symbols";

/** Market groups (config.ts SECTION_GROUPS) and the default interests. */
const GROUPS: Record<string, MsgKey> = {
  "Small caps": "grp.small",
  "US stocks": "grp.us",
  Europe: "grp.europe",
  Japan: "grp.japan",
  "China & Hong Kong": "grp.china",
  Oil: "grp.oil",
  Gold: "grp.gold",
  Banks: "grp.banks",
  "Real estate": "grp.realestate",
  "Securities firms": "grp.brokers",
  "Tech & retail": "grp.techretail",
  "Steel, energy & industrials": "grp.industrial",
  "Chip stocks": "grp.chips",
  "Vietnam stocks": "grp.vnstocks",
};

/** A market group, or a ticker when an impact names one ("^HSI" → "Hang Seng"). */
export const groupName = (t: T, name: string) => (GROUPS[name] ? t(GROUPS[name]) : symName(t, name));

/** Symbol labels that are words, not names ("Oil", "Gold", "Shanghai"). */
const SYMS: Record<string, MsgKey> = {
  "CL=F": "grp.oil",
  "GC=F": "grp.gold",
  "DX-Y.NYB": "sym.dollar",
  "^TNX": "sym.us10y",
  "000001.SS": "sym.shanghai",
};

export const symName = (t: T, symbol: string) => (SYMS[symbol] ? t(SYMS[symbol]) : symLabel(symbol));
