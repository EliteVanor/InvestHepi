/** V_42: the address of the page of the next 24 hours. */
import type { HomeId } from "../home-id";

export function todayPath(o: { market?: HomeId | null; lang?: string } = {}): string {
  const q = new URLSearchParams(Object.entries({ market: o.market, lang: o.lang }).filter((e): e is [string, string] => !!e[1]));
  return q.size ? `/today?${q}` : "/today";
}
