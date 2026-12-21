/**
 * A link to one story (V_31): `/?s=world&story=<id>` opens that section and scrolls to the card. Only
 * shared sections: a My Interests card exists for its reader alone, so it shares the site's address.
 */
import type { SectionId } from "../types";

export type StoryLink = { section: Exclude<SectionId, "interests">; id: string };
const SHARED = ["world", "us", "vn"] as const;

export function storyUrl(origin: string, section: SectionId, id: string): string {
  return section === "interests" ? `${origin}/` : `${origin}/?s=${section}&story=${encodeURIComponent(id)}`;
}

/** The story a page address points at, or null (anything malformed is ignored). */
export function readStoryLink(search: string): StoryLink | null {
  const p = new URLSearchParams(search);
  const section = SHARED.find((s) => s === p.get("s"));
  const id = p.get("story") ?? "";
  return section && /^[\w~-]{1,64}$/.test(id) ? { section, id } : null;
}
