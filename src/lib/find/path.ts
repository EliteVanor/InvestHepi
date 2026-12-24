/**
 * V_44: the address of a search. `/search?q=` opens too (somebody's link or a browser's search box), but the links and addresses this app
 * writes carry the words after a "#": a browser never sends that part to any server.
 */
export const searchPath = (q: string, lang: string, { section, days }: { section?: string; days?: number } = {}) => {
  const p = new URLSearchParams({ ...(section ? { market: section } : {}), ...(days ? { days: String(days) } : {}), ...(q.trim() ? { q: q.trim() } : {}) }).toString();
  return `/search?lang=${lang}${p ? `#${p}` : ""}`;
};
/** What an address asks for; the part after "#" wins. */
export function readSearch(search: string, hash: string): { q: string; market: string | null; days: number } {
  const [s, h] = [new URLSearchParams(search), new URLSearchParams(hash.replace(/^#/, ""))];
  const of = (k: string) => h.get(k) ?? s.get(k);
  return { q: (of("q") ?? "").slice(0, 60), market: of("market"), days: Number(of("days")) || 0 };
}
