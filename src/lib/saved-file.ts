/**
 * V_37: the saved stories and headlines as one file, to keep or to move to another phone. It is a small web page any
 * browser opens, with the same data inside for the app to read back. Pure. A file can come from anywhere, so reading
 * takes only the known fields, checks each one, and drops links that are not web addresses.
 */
import { langInfo } from "./languages";
import { isNewsItems } from "./ls-shape";
import { safeHttpUrl } from "./safe-url";
import { SAVED_MAX, isSavedStories, type SavedStory } from "./saved-stories";
import type { NewsItem } from "./types";

export interface SavedFile {
  stories: SavedStory[];
  headlines: NewsItem[];
}
/** Far above 50 stories and 200 headlines; anything larger is not ours. */
export const FILE_MAX = 2_000_000;
const OPEN = '<script type="application/json" id="investhepi-saved">';

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const link = (l: { source: string; title: string; link: string }) => {
  const href = safeHttpUrl(l.link);
  return `<li><small>${esc(l.source)}</small> ${href ? `<a href="${esc(href)}" rel="noreferrer">${esc(l.title)}</a>` : esc(l.title)}</li>`;
};

export function savedPage(f: SavedFile, o: { lang: string; title: string; headlines: string; date: (iso: string) => string }): string {
  const story = (s: SavedStory) => `<article lang="${langInfo(s.lang).code}"><h2>${esc(s.title)}</h2><p><small>${esc(o.date(s.savedAt))}</small></p>${[s.what, s.why].filter((x) => x !== undefined).map((x) => `<p>${esc(x)}</p>`).join("")}${s.links.length ? `<ul>${s.links.map(link).join("")}</ul>` : ""}</article>`;
  // "<" is written so that no text can close the data block.
  const data = JSON.stringify({ v: 1, ...f }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="${langInfo(o.lang).code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>${esc(o.title)}</title>
<style>body{max-width:680px;margin:0 auto;padding:20px;font:17px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}article{border-top:1px solid #8886;padding:8px 0}h2{font-size:1.2em;line-height:1.35}small{opacity:.75}</style></head>
<body><h1>${esc(o.title)}</h1>
${f.stories.map(story).join("\n")}
${f.headlines.length ? `<h2>${esc(o.headlines)}</h2><ul>${f.headlines.map(link).join("")}</ul>` : ""}
${OPEN}${data}</script></body></html>
`;
}

/** What the file holds, or null when it is not one of ours. */
export function readSavedPage(text: string): SavedFile | null {
  const from = text.indexOf(OPEN);
  if (from < 0 || text.length > FILE_MAX) return null;
  const to = text.indexOf("</script>", from);
  try {
    const v = JSON.parse(text.slice(from + OPEN.length, to < 0 ? undefined : to)) as { stories?: unknown; headlines?: unknown };
    if (!isSavedStories(v.stories) || !isNewsItems(v.headlines)) return null;
    const web = <L extends { link: string }>(l: L) => !!safeHttpUrl(l.link);
    return {
      stories: v.stories
        .filter((s) => Number.isFinite(Date.parse(s.savedAt)))
        .map(({ id, section, lang, savedAt, title, what, why, links }) => ({ id, section, lang, savedAt, title, what, why, links: links.filter(web).map((l) => ({ source: l.source, title: l.title, link: l.link })) })),
      headlines: v.headlines.filter((n) => web(n) && Number.isFinite(Date.parse(n.publishedAt))).map(({ id, title, link, source, publishedAt }) => ({ id, title, link, source, publishedAt }) as NewsItem),
    };
  } catch {
    return null;
  }
}

/** The list with the file's stories added. What is already here stays as it is; newest first. */
export function mergeSaved(here: SavedStory[], more: SavedStory[]): SavedStory[] {
  const have = new Set(here.map((s) => s.id));
  const fresh = more.filter((s) => !have.has(s.id) && have.add(s.id));
  return [...here, ...fresh].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)).slice(0, SAVED_MAX);
}
