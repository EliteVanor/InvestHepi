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

/** Starts the worker once the page is quiet, and tells it which files this visit already loaded. */
export function startOffline(): () => void {
  if (!("serviceWorker" in navigator)) return () => {};
  const id = window.setTimeout(() => {
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage({ type: "keep", urls: performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.includes("/_next/static/")) }))
      .catch(() => {});
  }, 5000);
  return () => window.clearTimeout(id);
}
