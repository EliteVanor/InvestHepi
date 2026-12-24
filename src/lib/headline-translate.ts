/**
 * Live headlines in the reader's language. Each headline is translated once per language and kept
 * (`tr:hl:<id>:<lang>`, 3 days); a request sends only the titles with no kept translation, in one
 * batch through the chunked translator. A failure returns the list as it was: news never errors.
 */
import { isLang } from "./languages";
import { createHash } from "node:crypto";
import { getMany, releaseLock, setJSON, takeLock } from "./store";
import { detectLang } from "./stories/cluster";
import { translateClock, translateSlots } from "./translate";
import type { NewsItem } from "./types";

export const hlKey = (id: string, lang: string) => `tr:hl:${id}:${lang}`;
const TTL_SEC = 3 * 86400;
/**
 * New titles translated per request; the rest wait for the next poll (page asks every 5 min).
 * Cost: a section adds ~60-100 new headlines a day, x ~50 tokens a title (in + out) = 3-5K tokens per
 * section per language per day, once per headline whatever the number of readers.
 */
export const HEADLINE_TRANSLATE_CAP = 40;
/** The route's share of the 60 s function: the translator starts no chunk after this. */
const BUDGET_MS = 40_000;

/** Whether a title is already in `lang` as far as we can tell (only English and Vietnamese are detected; any other target always translates). */
export const alreadyIn = (title: string, lang: string) => (lang === "en" || lang === "vi") && detectLang(title) === lang;

type Kept = { o: string; t: string };
/** After a batch failed, no new one for this language for two minutes: the page asked again every 12 s, and each time was one more full reply and one more call that failed (V_46). */
const REST_MS = 2 * 60_000;
const restUntil = new Map<string, number>();

/** Lay the kept translations over `out` (one MGET for every title that needs one); the titles still without one. */
async function applyKept(out: NewsItem[], lang: string): Promise<NewsItem[]> {
  const want = out.filter((n) => n.title?.trim() && !n.titleOrig && !alreadyIn(n.title, lang));
  if (!want.length) return [];
  const kept = await getMany<Kept>(want.map((n) => hlKey(n.id, lang))).catch(() => want.map(() => null));
  const need: NewsItem[] = [];
  want.forEach((n, i) => {
    const k = kept[i];
    if (k && k.o === n.title && typeof k.t === "string") {
      n.titleOrig = n.title;
      n.title = k.t;
    } else need.push(n);
  });
  return need;
}

/**
 * `items` with titles in `lang` where a translation exists (`titleOrig` keeps the original). Titles
 * without one are translated if `mayStart()` allows a new batch (it is asked once, only when a
 * batch would be sent). Never throws.
 * With `later` (a reader is waiting), the batch is handed to it and the list comes back at once with
 * `pending: true`, so the page asks again shortly: a reader never waits on the AI for headlines (V_25:
 * the Vietnam list took up to 40 s for English readers).
 */
export async function localizeHeadlines(
  items: NewsItem[],
  lang: string,
  mayStart: () => Promise<boolean> = async () => true,
  later?: (job: () => Promise<unknown>) => Promise<void>,
): Promise<{ items: NewsItem[]; pending: boolean }> {
  try {
    if (!isLang(lang) || !items.length) return { items, pending: false };
    const out = items.map((n) => ({ ...n }));
    const need = await applyKept(out, lang);
    const batch = need.slice(0, HEADLINE_TRANSLATE_CAP);
    if (!batch.length || translateClock.now() < (restUntil.get(lang) ?? 0)) return { items: out, pending: false };
    const run = () => translateLocked(batch.map((n) => ({ ...n })), lang, mayStart);
    if (later) {
      await later(run);
      return { items: out, pending: true };
    }
    await run();
    await applyKept(out, lang);
    return { items: out, pending: false };
  } catch (e) {
    console.error("headline translation failed:", e);
    return { items, pending: false };
  }
}

/** The waiting form (tests, scripts): translate what's missing, then return the list. */
export async function translateHeadlines(items: NewsItem[], lang: string, mayStart: () => Promise<boolean> = async () => true): Promise<NewsItem[]> {
  return (await localizeHeadlines(items, lang, mayStart)).items;
}

/**
 * One translation per batch across instances: the loser doesn't wait (polling would cost Redis reads);
 * the reader's next ask gets the winner's result. Results are kept per headline (`tr:hl:<id>:<lang>`).
 */
async function translateLocked(batch: NewsItem[], lang: string, mayStart: () => Promise<boolean>): Promise<void> {
  const lockKey = `tr:hl:lock:${lang}:${createHash("sha1").update(batch.map((n) => n.id).join("|")).digest("hex").slice(0, 16)}`;
  const token = await takeLock(lockKey, Math.ceil(BUDGET_MS / 1000) + 20);
  if (!token) return;
  try {
    // The previous holder may have finished between our cache read and our lock: send only what's still missing.
    const fresh = await applyKept(batch, lang);
    if (fresh.length) await translateBatch(fresh, lang, mayStart);
  } catch (e) {
    console.error("headline translation failed:", e);
  } finally {
    await releaseLock(lockKey, token).catch(() => {});
  }
}

async function translateBatch(batch: NewsItem[], lang: string, mayStart: () => Promise<boolean>): Promise<void> {
  if (!(await mayStart())) return;
  const done: { id: string; o: string; t: string }[] = [];
  const slots = batch.map((n) => ({ text: n.title, set: (v: string) => void done.push({ id: n.id, o: n.title, t: v }) }));
  try {
    await translateSlots(slots, lang, "news headlines", BUDGET_MS);
  } catch (e) {
    restUntil.set(lang, translateClock.now() + REST_MS);
    console.error("headline translation failed:", e);
    return; // nothing was written to the slots on failure
  }
  await Promise.all(done.map((d) => setJSON(hlKey(d.id, lang), { o: d.o, t: d.t } satisfies Kept, TTL_SEC).catch(() => {})));
}
