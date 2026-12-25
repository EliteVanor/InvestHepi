/** V_48: how many of our stories each outlet reported, from the days kept anyway (`said:*`, said.ts). A count, never a rating. */
import { DAY_MS } from "./dates";
import { type SaidDay, saidDate, saidKey } from "./said";
import { getMany, storeDown } from "./store";
import { LINK_SECTIONS, type LinkSection } from "./stories/link";
import { keep } from "./stories/page";

export const OUTLET_DAYS = 7;
export interface OutletStory {
  section: LinkSection;
  id: string;
  title: string;
  lang: string;
  at: string;
  date: string;
  alone: boolean;
}
export interface Outlet {
  name: string;
  stories: OutletStory[];
  alone: number;
  /** The most first. */
  sections: { section: LinkSection; n: number }[];
}

/** Pure. A story of several days counts once, as it was on its last day. */
export function countOutlets(days: { section: LinkSection; date: string; day: SaidDay | null }[]): Outlet[] {
  const stories = new Map<string, OutletStory & { outlets: string[] }>();
  for (const { section, date, day } of [...days].sort((a, b) => a.date.localeCompare(b.date)))
    for (const s of day?.stories ?? []) {
      const outlets = [...new Set(s.outlets.map((o) => o.trim()).filter(Boolean))];
      stories.set(`${section}:${s.id}`, { section, id: s.id, title: s.title, lang: day!.lang, at: s.at, date, alone: outlets.length === 1, outlets });
    }
  const by = new Map<string, OutletStory[]>();
  for (const { outlets, ...s } of stories.values()) for (const o of outlets) by.set(o, [...(by.get(o) ?? []), s]);
  return [...by]
    .map(([name, list]): Outlet => ({
      name,
      stories: list.sort((a, b) => b.at.localeCompare(a.at)),
      alone: list.filter((s) => s.alone).length,
      sections: LINK_SECTIONS.map((section) => ({ section, n: list.filter((s) => s.section === section).length })).filter((s) => s.n).sort((a, b) => b.n - a.n),
    }))
    .sort((a, b) => b.stories.length - a.stories.length || a.name.localeCompare(b.name));
}

/** One MGET in 5 minutes. Null: the database refuses. */
export const loadOutlets = (now = Date.now()): Promise<Outlet[] | null> =>
  keep("outlets", now, async () => {
    const want = LINK_SECTIONS.flatMap((section) => Array.from({ length: OUTLET_DAYS }, (_, i) => ({ section, date: saidDate(section, now - i * DAY_MS) })));
    const days = await getMany<SaidDay>(want.map((w) => saidKey(w.section, w.date)));
    return storeDown() ? null : countOutlets(want.map((w, i) => ({ ...w, day: days[i] })));
  }).catch(() => null);
