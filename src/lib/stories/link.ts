/**
 * Links to one story. `/s/<section>/<id>` is the story's own page (V_33), what readers share. The app's address
 * `/?s=<section>&story=<id>` (V_31's shared links, and the page's way back) opens that section and scrolls to the
 * card; `&ask=<n>` also opens Ask AI about it with the card's n-th question typed in, never sent. Only shared
 * sections: a My Interests card exists for its reader alone, so it shares the site's address.
 */
import { linkToSend } from "../page-lang";
import { SHARED_SECTIONS, type SectionId } from "../types";

export type LinkSection = Exclude<SectionId, "interests">;
export type StoryLink = { section: LinkSection; id: string; ask?: number };
export const LINK_SECTIONS = SHARED_SECTIONS;
export const STORY_ID_RE = /^[\w~-]{1,64}$/;

export const linkSection = (s: unknown): LinkSection | null => LINK_SECTIONS.find((x) => x === s) ?? null;

/** The story's own page. `lang`: a reader's own choice; links to other people leave it out (`storyUrl`). */
export function storyPath(section: LinkSection, id: string, lang?: string): string {
  return `/s/${section}/${encodeURIComponent(id)}${lang ? `?lang=${lang}` : ""}`;
}

/** The app, opened at this story. */
export function appStoryPath(section: LinkSection, id: string, ask?: number): string {
  return `/?s=${section}&story=${encodeURIComponent(id)}${ask === undefined ? "" : `&ask=${ask}`}`;
}

/**
 * What "Share" sends. `pages`: story pages are public here (accounts mode); a password-protected app has none. `lang`: the
 * language of the text it goes with (`hl`, page-lang.ts), so the one who opens it still reads their own.
 */
export function storyUrl(origin: string, section: SectionId, id: string, o: { pages: boolean; lang?: string }): string {
  const s = linkSection(section);
  if (!s) return `${origin}/`;
  return `${origin}${o.pages ? (o.lang ? linkToSend(storyPath(s, id), o.lang) : storyPath(s, id)) : appStoryPath(s, id)}`;
}

/** The story a page address points at, or null (anything malformed is ignored). */
export function readStoryLink(search: string): StoryLink | null {
  const p = new URLSearchParams(search);
  const section = linkSection(p.get("s"));
  const id = p.get("story") ?? "";
  if (!section || !STORY_ID_RE.test(id)) return null;
  const ask = p.get("ask");
  return ask && /^[0-2]$/.test(ask) ? { section, id, ask: Number(ask) } : { section, id };
}
