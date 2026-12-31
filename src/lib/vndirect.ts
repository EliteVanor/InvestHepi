/** VNDirect's public data service: its address, how long it may take, and the shape every table answers in. */
import { SourceRest } from "./source-rest";

export const VND = "https://api-finfo.vndirect.com.vn/v4";
/** Its large tables took up to 5 seconds on a good day (V_59), so it gets longer than the other price sources. */
export const VND_WAIT_MS = 8000;
/** Only a whole wait without an answer counts: it is the one source for some levels, and a quick failure costs a reader no time. */
export const vndirectRest = new SourceRest(60_000, Infinity);
export type VndRow = Record<string, unknown>;
export const rowsOf = (j: unknown): VndRow[] => {
  const d = (j as { data?: unknown })?.data;
  return Array.isArray(d) ? (d as VndRow[]) : [];
};
