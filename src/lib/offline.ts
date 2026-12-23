/**
 * V_33: the last briefings on the device, so the app opens without a network (with public/sw.js, which keeps the
 * page itself). Only the shared sections, which are the same for everyone: My Interests is personal and is not
 * kept. Read only when a request never reached the server. Every call is safe where the browser has no Cache API.
 */
import type { Digest, SectionId } from "./types";
import { linkSection } from "./stories/link";

const CACHE = "ih-briefings-1";
const key = (section: SectionId, lang: string) => `/offline/${section}/${lang}`;
const open = async () => (typeof caches === "undefined" ? null : caches.open(CACHE).catch(() => null));

/** fetch() rejects with a TypeError when there is no answer at all (offline, a dropped connection); an error status is not that. */
export const noAnswer = (e: unknown): boolean => e instanceof TypeError;

export async function saveBriefing(section: SectionId, lang: string, d: Digest): Promise<void> {
  if (!linkSection(section)) return;
  const c = await open();
  await c?.put(key(section, lang), new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } })).catch(() => {});
}

export async function savedBriefing(section: SectionId, lang: string): Promise<Digest | null> {
  const c = await open();
  const r = await c?.match(key(section, lang)).catch(() => undefined);
  const d = (await r?.json().catch(() => null)) as Digest | null | undefined;
  // Another version of the app may have saved it: only what the page needs to draw is accepted.
  return d && d.section === section && typeof d.generatedAt === "string" && Array.isArray(d.news) && Array.isArray(d.quotes) && !!d.analysis ? d : null;
}

/** The numbers of the day (V_35), the same for everyone. The 1 is the shape's version: change it when a saved copy would no longer draw. */
const dayKey = (market: string) => `/offline/day1/${market}`;
export async function saveDay(market: string, day: { at: string; missing: unknown[] }): Promise<void> {
  const c = await open();
  await c?.put(dayKey(market), new Response(JSON.stringify(day), { headers: { "Content-Type": "application/json" } })).catch(() => {});
}
export async function savedDay<T extends { at: string; missing: unknown[] }>(market: string): Promise<T | null> {
  const c = await open();
  const d = (await (await c?.match(dayKey(market)).catch(() => undefined))?.json().catch(() => null)) as T | null | undefined;
  return d && typeof d.at === "string" && Array.isArray(d.missing) ? d : null;
}

/** The series of "The long view" (V_40), the same for everyone. The 1 is the shape's version. */
const longKey = (id: string) => `/offline/long1/${id}`;
export async function saveLong(id: string, reply: { d: number[]; v: number[] }): Promise<void> {
  const c = await open();
  await c?.put(longKey(id), new Response(JSON.stringify(reply), { headers: { "Content-Type": "application/json" } })).catch(() => {});
}
export async function savedLong<T extends { at: string; d: number[]; v: number[] }>(id: string): Promise<T | null> {
  const c = await open();
  const r = (await (await c?.match(longKey(id)).catch(() => undefined))?.json().catch(() => null)) as T | null | undefined;
  return r && typeof r.at === "string" && Array.isArray(r.d) && Array.isArray(r.v) && r.d.length === r.v.length ? r : null;
}

/** Starts the worker once the page is quiet, and tells it which files this visit already loaded. `page`: this page's own address, for one that must open again without a network after a single visit (the worker takes only addresses on its list). */
export function startOffline({ after = 5000, page }: { after?: number; page?: string } = {}): () => void {
  if (!("serviceWorker" in navigator)) return () => {};
  const id = window.setTimeout(() => {
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage({ type: "keep", urls: performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.includes("/_next/static/")), page }))
      .catch(() => {});
  }, after);
  return () => window.clearTimeout(id);
}
