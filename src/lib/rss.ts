/** V_33: an RSS 2.0 feed of a section's story cards, for feed readers. Pure: the briefing comes from the store, no AI. */
import type { T } from "./i18n/core";
import { storyPath, type LinkSection } from "./stories/link";
import type { StoryCard } from "./stories/types";

/** XML text: the five entities, and control characters XML 1.0 forbids dropped. */
export const xml = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export function rssFeed(o: { base: string; section: LinkSection; name: string; lang: string; t: T; cards: StoryCard[]; at: string }): string {
  const { base, section, lang, t } = o;
  const items = [...o.cards]
    .sort((a, b) => b.explainedAt.localeCompare(a.explainedAt))
    .map((c) => {
      const url = `${base}${storyPath(section, c.id, lang)}`;
      const body = [c.what, `${t("story.why")}: ${c.why}`, `${t("story.sources")}: ${c.outlets.join(", ")}`, t("story.trust")].join("\n\n");
      // The id carries the version, so a reader shows a re-explained story again.
      return `<item><title>${xml(c.title)}</title><link>${xml(url)}</link><guid isPermaLink="false">${xml(`${section}:${c.id}:${c.explainedAt}`)}</guid><pubDate>${new Date(c.explainedAt).toUTCString()}</pubDate><description>${xml(body)}</description></item>`;
    });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(`InvestHepi · ${o.name}`)}</title><link>${xml(`${base}/?s=${section}`)}</link><atom:link href="${xml(`${base}/rss/${section}?lang=${lang}`)}" rel="self" type="application/rss+xml"/><description>${xml(t("story.heading"))}</description><language>${lang}</language><lastBuildDate>${new Date(o.at).toUTCString()}</lastBuildDate><ttl>60</ttl>
${items.join("\n")}
</channel></rss>
`;
}
