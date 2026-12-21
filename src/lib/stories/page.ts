/**
 * V_33: what a story's own page (`/s/<section>/<id>`) shows, read from the store: never AI, never a news fetch.
 * Cost: the section's briefing is one MGET per language, kept 5 minutes in this instance, and a story in it costs
 * nothing more; any other id is one read (its card), a hit or a miss kept as long. A card in another language is
 * one more read (its cached translation). A crawler walking ids can't start a model.
 */
import { isStaleBriefing, loadDigest } from "../briefings";
import { multiUser } from "../mode";
import { storeDown, withMemo } from "../store";
import { cachedCards } from "../translate";
import type { Digest } from "../types";
import type { LinkSection } from "./link";
import { STORY_ID_RE } from "./link";
import { loadCards } from "./store";
import type { StoryCard } from "./types";
import { cardMembers } from "./view";

export interface StoryView {
  card: StoryCard;
  /** Still in the section's current briefing. */
  current: boolean;
  /** Its neighbours in that briefing. */
  prev: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  sources: { source: string; title: string; link: string }[];
}
export type StoryRead = { kind: "ok"; view: StoryView } | { kind: "gone" } | { kind: "down" };

/** Public pages exist only where reading needs no password: accounts mode, or no password set. */
export const publicReading = () => multiUser() || !process.env.APP_PASSWORD?.trim();

const KEEP_MS = 5 * 60_000;
const MAX_KEPT = 500;
const kept = new Map<string, { until: number; value: Promise<unknown> }>();

/** One read per key per 5 minutes in this instance; a read that finds the store refusing is not kept. */
function keep<T>(key: string, now: number, read: () => Promise<T>): Promise<T> {
  const had = kept.get(key);
  if (had && had.until > now) return had.value as Promise<T>;
  if (kept.size >= MAX_KEPT) for (const [k, v] of kept) if (v.until <= now || kept.size >= MAX_KEPT) kept.delete(k);
  const value = withMemo(read).then((v) => {
    if (storeDown()) kept.delete(key);
    return v;
  });
  kept.set(key, { until: now + KEEP_MS, value });
  value.catch(() => kept.delete(key));
  return value;
}
/** Tests only. */
export const resetStoryPages = () => kept.clear();

/** The section's stored briefing in `lang` (or as written, when no translation is cached). */
export const sectionBriefing = (section: LinkSection, lang: string, now = Date.now()): Promise<Digest | null> => keep(`d:${section}:${lang}`, now, () => loadDigest(section, undefined, lang));

export async function readStory(section: LinkSection, id: string, lang: string, now = Date.now()): Promise<StoryRead> {
  if (!STORY_ID_RE.test(id)) return { kind: "gone" };
  const d = await sectionBriefing(section, lang, now).catch(() => null);
  const cards = d?.stories ?? [];
  // A briefing over a day old is not "today's list": its stories open, marked with their date.
  const fresh = !!d && !isStaleBriefing(d, now);
  const i = cards.findIndex((c) => c.id === id);
  const near = (c?: StoryCard) => (c ? { id: c.id, title: c.title } : null);
  if (d && i >= 0) {
    const sources = cardMembers(cards[i], d.news).map((n) => ({ source: n.source, title: n.title, link: n.link }));
    // The translated briefing's cards keep the language they were written in as `lang`: the text is the briefing's.
    return { kind: "ok", view: { card: { ...cards[i], lang: d.language ?? cards[i].lang }, current: fresh, prev: fresh ? near(cards[i - 1]) : null, next: fresh ? near(cards[i + 1]) : null, sources } };
  }
  const card = await keep(`c:${section}:${id}:${lang}`, now, async () => {
    const c = (await loadCards(section, [id], new Date(now)))[id];
    if (!c || c.lang === lang) return c ?? null;
    const [t] = await cachedCards([c], lang);
    return t.what === c.what ? c : { ...t, lang };
  }).catch(() => null);
  if (!card) return { kind: storeDown() ? "down" : "gone" };
  return { kind: "ok", view: { card, current: false, prev: null, next: fresh ? near(cards[0]) : null, sources: [] } };
}

/** The reader's language for a server-rendered page: the link's, else the browser's first one we speak. */
export function pageLang(param: string | undefined, acceptLanguage: string | null, isLang: (c: unknown) => boolean): string {
  if (isLang(param)) return param!;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return "en";
}
