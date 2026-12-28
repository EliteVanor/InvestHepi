/**
 * V_44: what each shared section said on a day, short enough to keep for weeks: `said:<section>:<date>` as it was written, and
 * `said:<section>:<date>:<lang>` once somebody's language was translated anyway. The full briefings are gone after about two days.
 * The date is the section's own: Hanoi for Vietnam, New York for the US, UTC for the world. No AI and no news request of its own.
 *
 * Cost: one read and one write for each briefing and each translation of one, about 30 and at most 240 commands a day.
 */
import { dayIn, HANOI, NY } from "./dates";
import { getJSON, setJSON } from "./store";
import { safeHttpUrl } from "./safe-url";
import { LINK_SECTIONS, type LinkSection } from "./stories/link";
import type { Digest } from "./types";

/** Search looks back two weeks; a day page opens for as long as its day is kept. */
export const SAID_KEEP_DAYS = 45;
export const SAID_ZONE: Record<LinkSection, string> = { vn: HANOI, us: NY, world: "UTC" };
const MOST_STORIES = 24;
const MOST_LINKS = 4;

export interface SaidStory {
  id: string;
  title: string;
  /** Nothing for a story without AI: its title and who published it. */
  what?: string;
  why?: string;
  /** V_47: what the card said to watch next, for "the story so far" in the reader's language. */
  watch?: string;
  outlets: string[];
  links?: { source: string; link: string }[];
  symbols: string[];
  /** When this text was written. */
  at: string;
}
export interface SaidDay {
  /** The language of the texts. */
  lang: string;
  /** The day's last briefing. */
  at: string;
  headline?: string;
  big?: string[];
  stories: SaidStory[];
}

export const saidKey = (section: LinkSection, date: string, lang?: string) => `said:${section}:${date}${lang ? `:${lang}` : ""}`;
export const saidDate = (section: LinkSection, at: Date | number) => dayIn(SAID_ZONE[section], at);

const cut = (s: string | undefined, most: number) => (s && s.length > most ? `${s.slice(0, most - 1).trimEnd()}…` : s);

/** A briefing in short. Pure. */
export function saidFrom(d: Digest): SaidDay {
  const news = new Map(d.news.map((n) => [n.id, n]));
  const links = (ids: string[]) =>
    ids.flatMap((id) => {
      const n = news.get(id);
      const link = n && safeHttpUrl(n.link);
      return n && link ? [{ source: n.source, link }] : [];
    }).slice(0, MOST_LINKS);
  const cards = (d.stories ?? []).map((c): SaidStory => ({ id: c.id, title: c.title, what: cut(c.what, 420), why: cut(c.why, 320), ...(c.watch ? { watch: cut(c.watch, 180) } : {}), outlets: c.outlets.slice(0, 6), links: links(c.memberIds), symbols: c.markets.map((m) => m.symbol).slice(0, 6), at: c.explainedAt }));
  const plain = (d.plainStories ?? []).map((s): SaidStory => ({ id: s.id, title: news.get(s.headId)?.title ?? s.title, outlets: s.outlets.slice(0, 6), links: s.links.flatMap((l) => (safeHttpUrl(l.link) ? [{ source: l.source, link: l.link }] : [])).slice(0, MOST_LINKS), symbols: s.symbols.slice(0, 6), at: s.at }));
  const written = d.provider !== "rules";
  return { lang: d.language ?? "en", at: d.generatedAt, ...(written && d.analysis.headline ? { headline: d.analysis.headline } : {}), ...(written && d.bigPicture?.length ? { big: d.bigPicture } : {}), stories: [...cards, ...plain].slice(0, MOST_STORIES) };
}

/** The day so far with one more briefing: its newest words for each story, and the stories only the earlier ones had. Pure. */
export function mergeSaid(had: SaidDay | null, now: SaidDay): SaidDay {
  if (!had || had.lang !== now.lang) return now;
  if (had.at > now.at) [had, now] = [now, had];
  const ids = new Set(now.stories.map((s) => s.id));
  // A story that was explained earlier in the day stays explained when a later briefing has only its headline (V_54).
  const told = new Map(had.stories.filter((s) => s.what).map((s) => [s.id, s]));
  return { ...now, headline: now.headline ?? had.headline, big: now.big ?? had.big, stories: [...now.stories.map((s) => (s.what ? s : (told.get(s.id) ?? s))), ...had.stories.filter((s) => !ids.has(s.id))].slice(0, MOST_STORIES) };
}

/** Which section a stored briefing's key belongs to ("digest:vn:en" → vn); an interest set's briefing is its readers' own and is not kept here. */
export function sectionOfPrefix(prefix: string): LinkSection | null {
  const m = prefix.match(/^digest:(\w+):en$/);
  return m ? (LINK_SECTIONS.find((s) => s === m[1]) ?? null) : null;
}

/** Keep a briefing that was just stored at `prefix`, or its translation. Never throws: the briefing itself is what matters. */
export async function keepSaid(prefix: string, d: Digest, translated = false): Promise<void> {
  try {
    const section = sectionOfPrefix(prefix);
    if (!section || !(d.stories?.length || d.plainStories?.length)) return;
    const key = saidKey(section, saidDate(section, Date.parse(d.generatedAt)), translated ? d.language : undefined);
    await setJSON(key, mergeSaid(await getJSON<SaidDay>(key), saidFrom(d)), SAID_KEEP_DAYS * 86400);
  } catch (e) {
    console.error("keeping the day failed:", (e as Error).message);
  }
}
