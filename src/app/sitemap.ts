import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";
import { isStaleBriefing } from "@/lib/briefings";
import { LINK_SECTIONS, storyPath } from "@/lib/stories/link";
import { TERM_IDS } from "@/lib/terms/ids";
import { LONG_IDS, longPath } from "@/lib/long/series";
import { stockPath } from "@/lib/stock/who";
import { BIG_VN } from "@/lib/vnlist";
import { publicReading, sectionBriefing } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

/** Companies people look up most, beside the largest Vietnamese ones. A company page read by a crawler asks no price source. */
const US_PAGES = ["NVDA", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AVGO", "AMD", "INTC", "NFLX", "JPM", "BAC", "WMT", "COST", "KO", "PEP", "DIS", "NKE", "BA", "XOM", "CVX", "PFE", "LLY", "JNJ", "UNH", "V", "MA", "ORCL", "MU"];

/** The public pages, the built-in glossary and the current stories of the three shared sections (their briefings, kept 5 minutes; no other read). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  if (!base) return [];
  const pages = ["/", "/start", "/safe", "/how", "/learn", ...TERM_IDS.map((id) => `/learn/${id}`), "/install", "/about", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}` }));
  if (!publicReading()) return pages;
  pages.push(...["/today", "/week", "/corrections", "/outlets", "/search", "/long", ...LONG_IDS.map((i) => longPath({ i }))].map((p) => ({ url: `${base}${p}` })), ...LINK_SECTIONS.map((s) => ({ url: `${base}/day/${s}` })), ...[...BIG_VN, ...US_PAGES].map((s) => ({ url: `${base}${stockPath(s)}` })));
  const digests = await Promise.all(LINK_SECTIONS.map((s) => sectionBriefing(s, s === "vn" ? "vi" : "en").catch(() => null)));
  return [...pages, ...digests.flatMap((d, i) => (d && !isStaleBriefing(d) ? (d.stories ?? []) : []).map((c) => ({ url: `${base}${storyPath(LINK_SECTIONS[i], c.id)}`, lastModified: c.explainedAt })))];
}
