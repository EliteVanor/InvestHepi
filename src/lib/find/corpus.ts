/**
 * V_44: what the search looks through that comes from the store: the live headline lists, what each section said in the last two
 * weeks (said.ts) and the headlines' translations. One copy per language and instance, five minutes old at most.
 *
 * Cost: no search sends more than one command. The first one of an instance reads everything in one MGET; the headlines' translations
 * need the headlines first, so the next search reads those; every other search within five minutes reads nothing.
 */
import { inTime, keeper } from "../day-parts";
import { hlKey } from "../headline-translate";
import { liveWhileStoreDown, loadHeadlines, newsKey } from "../headlines";
import { addDays } from "../markets";
import { saidDate, saidKey, type SaidDay, type SaidStory } from "../said";
import { getJSON, getMany, prefetch, storeDown, withMemo } from "../store";
import { LINK_SECTIONS, type LinkSection } from "../stories/link";
import { VN_LIST_KEY, vnListings, type VnListing } from "../vnlist";
import { foldText } from "./text";

export const SAID_DAYS = 14;
const KEEP_MS = 5 * 60_000;
/** While the store refuses, the feeds are asked; a reader does not wait longer than this for them. */
const FEEDS_MS = 3000;

export interface OldStory {
  section: LinkSection;
  date: string;
  story: SaidStory;
  lang: string;
  title: string;
  text: string;
}
export interface Line {
  section: LinkSection;
  id: string;
  title: string;
  link: string;
  source: string;
  at: string;
  /** What is compared: the title as published and its translation. */
  names: string[];
  shown?: string;
}
export interface Corpus {
  stories: OldStory[];
  lines: Line[];
  vn: VnListing[];
  /** At least one day is stored. */
  stored: boolean;
}

const held = keeper(16);
const told = new Map<string, { until: number; words: Map<string, string> }>();
/** Tests only. */
export const clearCorpus = () => {
  held.clear();
  told.clear();
};

export function corpus(lang: string, now = new Date()): Promise<Corpus | null> {
  return held.get(lang, now.getTime(), KEEP_MS, () =>
    withMemo(async () => {
      const days = LINK_SECTIONS.flatMap((section) => Array.from({ length: SAID_DAYS + 1 }, (_, i) => ({ section, date: addDays(saidDate(section, now), -i) })));
      await prefetch([...days.flatMap((d) => [saidKey(d.section, d.date), saidKey(d.section, d.date, lang)]), ...LINK_SECTIONS.map((s) => newsKey(s)), VN_LIST_KEY]);
      const vn = await vnListings();
      const stories: OldStory[] = [];
      const seen = new Set<string>();
      for (const { section, date } of days) {
        const [base, own] = await Promise.all([getJSON<SaidDay>(saidKey(section, date)), getJSON<SaidDay>(saidKey(section, date, lang))]);
        const mine = new Map((own?.stories ?? []).map((s) => [s.id, s]));
        for (const s of base?.stories ?? own?.stories ?? []) {
          // The newest day that has it stands for the story; the earlier ones are on their own day pages.
          if (seen.has(`${section}:${s.id}`)) continue;
          seen.add(`${section}:${s.id}`);
          const shown = mine.get(s.id) ?? s;
          stories.push({ section, date, story: shown, lang: mine.has(s.id) ? own!.lang : (base ?? own)!.lang, title: foldText(`${shown.title} ${shown === s ? "" : s.title}`), text: foldText([shown.title, shown.what, shown.why, s.title, s.what, s.why, ...s.outlets].filter(Boolean).join(" ")) });
        }
      }
      const lines: Line[] = [];
      const links = new Set<string>();
      const lists = await Promise.all(LINK_SECTIONS.map(async (s) => [s, await loadHeadlines(s).then((had) => inTime(liveWhileStoreDown(s, had, now), FEEDS_MS).then((l) => l ?? had)).catch(() => null)] as const));
      for (const [section, list] of lists)
        for (const n of list?.items ?? []) {
          if (links.has(n.link)) continue;
          links.add(n.link);
          lines.push({ section, id: n.id, title: n.title, link: n.link, source: n.source, at: n.publishedAt, names: [foldText(n.title)] });
        }
      if (!lines.length && storeDown()) throw new Error("nothing to search yet"); // asked again in a minute, not in five
      return { stories, lines, vn, stored: stories.length > 0 };
    }),
  );
}

/** Headlines with their translations laid over them; the translations are read by the search after the one that read the headlines. */
export async function linesIn(lang: string, c: Corpus, justRead: boolean, now = Date.now()): Promise<Line[]> {
  let had = told.get(lang);
  if (!justRead && (!had || had.until <= now) && !storeDown()) {
    const ids = [...new Set(c.lines.map((l) => l.id))];
    const kept = await getMany<{ o: string; t: string }>(ids.map((id) => hlKey(id, lang))).catch(() => []);
    had = { until: now + KEEP_MS, words: new Map(ids.flatMap((id, i) => (typeof kept[i]?.t === "string" ? [[id, kept[i]!.t] as const] : []))) };
    told.set(lang, had);
  }
  const words = had?.words;
  return words?.size ? c.lines.map((l) => (words.has(l.id) ? { ...l, shown: words.get(l.id)!, names: [...l.names, foldText(words.get(l.id)!)] } : l)) : c.lines;
}
