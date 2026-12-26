/**
 * V_50: briefings while the database is away. Since Dec 20 2026 no AI runs while the store refuses, because the store counts what AI
 * costs. That stays the rule, with one exception that the owner allowed on Dec 26 2026 (V_52): the World, US and Vietnam briefings, each
 * once in 6 hours for all readers together (12 a day), written after a reader's reply has been sent and kept in Next's data cache
 * (keep-outside.ts). Same prompt and same checks as always. `BRIEFINGS_WITHOUT_DATABASE=0` takes the exception back.
 *
 * It has no memory: no predictions, emails, interest sets, story steps, corrections or new words, and nothing of it is ever written to the
 * database. One is written only while the database refuses. It is shown until the database holds a fresh briefing again: a used-up database
 * answers for some minutes and refuses again (seen on Dec 25), and the stored briefing is days old by then.
 *
 * Reading is here, writing in spare-write.ts (it needs the whole pipeline, which the pages that only read must not load).
 */
import { isStaleBriefing, loadDigest } from "./briefings";
import type { SharedSection } from "./config";
import { getOutside } from "./keep-outside";
import type { Digest } from "./types";

export const SPARE_EVERY_MS = 6 * 3600_000;
/** An older one is not shown: then the plain headlines say more. */
export const SPARE_MAX_AGE_MS = 12 * 3600_000;
export const spareAllowed = () => !/^(0|false|no|off)$/i.test(process.env.BRIEFINGS_WITHOUT_DATABASE?.trim() ?? "");

export interface Kept {
  at: number;
  digest: Digest;
}
export const turnOf = (now: number) => Math.floor(now / SPARE_EVERY_MS);
export const textKey = (s: SharedSection, turn: number, lang?: string) => `briefing:${s}:${turn}${lang ? `:${lang}` : ""}`;
/** What this process has read from the cache: a briefing never changes once it is kept. */
const mine = new Map<string, Kept>();
export async function readKept(key: string): Promise<Kept | null> {
  const k = mine.get(key) ?? (await getOutside<Kept>(key));
  if (!k?.digest?.stories?.length || !Number.isFinite(k.at)) return null;
  if (!mine.has(key)) {
    if (mine.size > 30) mine.clear();
    mine.set(key, k);
  }
  return k;
}
export async function newestSpare(section: SharedSection, now: number): Promise<Kept | null> {
  // 12 hours can reach back over two turns.
  for (const turn of [turnOf(now), turnOf(now) - 1, turnOf(now) - 2]) {
    const k = await readKept(textKey(section, turn));
    if (k && k.at <= now + 60_000 && now - k.at <= SPARE_MAX_AGE_MS) return k;
  }
  return null;
}

/** The briefing kept outside, at most 12 hours old. In `lang` when a translation is kept, else as written. Only for a caller that found the stored one missing or old. */
export async function spareBriefing(section: SharedSection, now = Date.now(), lang?: string): Promise<Digest | null> {
  if (!spareAllowed()) return null;
  const k = await newestSpare(section, now);
  if (!k) return null;
  const tr = lang && lang !== k.digest.language ? await readKept(textKey(section, turnOf(k.at), lang)) : null;
  return structuredClone((tr ?? k).digest);
}

/** What a reader of a shared section gets: the stored briefing, or the spare one while the stored one is missing or old. */
export async function sectionNow(section: SharedSection, lang?: string, now = Date.now()): Promise<Digest | null> {
  const d = await loadDigest(section, undefined, lang);
  if (d && !isStaleBriefing(d, now)) return d;
  return (await spareBriefing(section, now, lang)) ?? d;
}

/** Tests: a fresh process. */
export const forgetRead = () => mine.clear();
