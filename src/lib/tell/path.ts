/** V_45: the addresses of the large-word page, the class sheet and their picture. Browser-safe. */
import type { LinkSection } from "../stories/link";

/** In an address, instead of a story's id: the section's first story, whichever it is when the page opens. */
export const TODAY_ID = "today";
export const PAGES_TO = ["parents", "class"] as const;
export type PageTo = (typeof PAGES_TO)[number];
export const pageTo = (s: unknown): PageTo => (s === "class" ? "class" : "parents");

export const tellPath = (section: LinkSection, id: string, to: PageTo) => `/tell/${section}/${encodeURIComponent(id)}${to === "class" ? "?to=class" : ""}`;
export const tellImage = (section: LinkSection, id: string, lang: string) => `/tell/${section}/${encodeURIComponent(id)}/image?lang=${lang}`;
