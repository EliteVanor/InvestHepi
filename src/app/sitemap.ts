import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";
import { isStaleBriefing } from "@/lib/briefings";
import { LINK_SECTIONS, storyPath } from "@/lib/stories/link";
import { TERM_IDS } from "@/lib/terms/ids";
import { publicReading, sectionBriefing } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

/** The public pages, the built-in glossary and the current stories of the three shared sections (their briefings, kept 5 minutes; no other read). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  if (!base) return [];
  const pages = ["/", "/start", "/safe", "/learn", ...TERM_IDS.map((id) => `/learn/${id}`), "/install", "/about", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}` }));
  if (!publicReading()) return pages;
  pages.push(...LINK_SECTIONS.map((s) => ({ url: `${base}/day/${s}` })));
  const digests = await Promise.all(LINK_SECTIONS.map((s) => sectionBriefing(s, s === "vn" ? "vi" : "en").catch(() => null)));
  return [...pages, ...digests.flatMap((d, i) => (d && !isStaleBriefing(d) ? (d.stories ?? []) : []).map((c) => ({ url: `${base}${storyPath(LINK_SECTIONS[i], c.id)}`, lastModified: c.explainedAt })))];
}
