/**
 * V_47: a followed story among the stories on the screen, for when no thread is stored (the database refuses, or the story has only
 * just begun). The same rule that links stories on the server (thread.ts). Loaded on demand: its word lists are not in the first load.
 */
import { followOf, type Follow } from "../follows";
import type { Digest } from "../types";
import type { LinkSection } from "./link";
import { linkSection } from "./link";
import { sameEvent, signOf } from "./thread";
import { cardMembers } from "./view";

interface Seen {
  id: string;
  title: string;
  at: string;
  titles: string[];
}
/** The stories of a briefing with their headlines as the outlets wrote them. */
function storiesOf(d: Digest): Seen[] {
  const written = new Map(d.news.map((n) => [n.id, n.titleOrig ?? n.title]));
  if (d.stories?.length) return d.stories.map((c) => ({ id: c.id, title: c.title, at: c.explainedAt, titles: cardMembers(c, d.news).map((n) => n.titleOrig ?? n.title) }));
  return (d.plainStories ?? []).map((s) => ({ id: s.id, title: d.news.find((n) => n.id === s.headId)?.title ?? s.title, at: s.at, titles: [...new Set([written.get(s.headId) ?? s.title, ...s.links.map((l) => l.title)])] }));
}

/** What the reader starts to follow, from the briefing on the screen. */
export function followFrom(d: Digest, id: string): Follow | null {
  const section = linkSection(d.section);
  const s = storiesOf(d).find((x) => x.id === id);
  if (!section || !s) return null;
  const card = d.stories?.find((c) => c.id === id);
  const sign = signOf(s.titles.length ? s.titles : [s.title]);
  return { id: card?.thread?.id ?? id, section, title: s.title, lang: d.language ?? card?.lang ?? "en", seen: s.at, ...(sign ? { sign } : {}) };
}
/** The same on the story's own page, which has the card's texts and headlines only. */
export function followPage(f: { id: string; section: LinkSection; title: string; lang: string; at: string; titles: string[] }): Follow {
  const sign = signOf(f.titles.length ? f.titles : [f.title]);
  return { id: f.id, section: f.section, title: f.title, lang: f.lang, seen: f.at, ...(sign ? { sign } : {}) };
}

/** Where this story stands in the briefing on the screen, or null. */
export function onScreen(d: Digest, f: Follow): { id: string; title: string; at: string } | null {
  if (d.section !== f.section) return null;
  const card = d.stories?.find((c) => followOf([f], d.section, c));
  if (card) return { id: card.id, title: card.title, at: card.explainedAt };
  const list = storiesOf(d);
  const same = list.find((s) => s.id === f.id) ?? (f.sign ? list.find((s) => { const x = signOf(s.titles); return !!x && sameEvent(x, f.sign!); }) : undefined);
  return same ? { id: same.id, title: same.title, at: same.at } : null;
}
