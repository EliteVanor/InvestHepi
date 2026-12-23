/** VNDirect's public data service: its address and the shape every table answers in. */
export const VND = "https://api-finfo.vndirect.com.vn/v4";
export type VndRow = Record<string, unknown>;
export const rowsOf = (j: unknown): VndRow[] => {
  const d = (j as { data?: unknown })?.data;
  return Array.isArray(d) ? (d as VndRow[]) : [];
};
