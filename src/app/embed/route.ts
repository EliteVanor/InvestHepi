/**
 * V_45: GET /embed?section=world&lang=vi → today's first headline with a link, as a small page for a frame on a blog or a school
 * page. Plain HTML: no script, no cookie, no picture, nothing that counts a visitor. The only address of ours another site may
 * frame (next.config.mjs), and there is nothing in it to press but the link. The same for everybody, so the CDN answers most.
 */
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo } from "@/lib/languages";
import { linkToSend, pageLang } from "@/lib/page-lang";
import { xml } from "@/lib/rss";
import { linkSection, storyPath } from "@/lib/stories/link";
import { publicReading } from "@/lib/stories/page";
import { clip } from "@/lib/stories/view";
import { tell } from "@/lib/tell/make";
import { TODAY_ID } from "@/lib/tell/path";
import { readTell } from "@/lib/tell/read";
import { tellWords } from "@/lib/tell/words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STYLE = `:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;background:#fff;color:#1c1c1e}
main{padding:14px 16px;border:1px solid #d1d1d6;border-radius:12px;min-height:100vh}p{margin:0 0 6px;font-size:14px;color:#55555a}h1{margin:0 0 8px;font-size:18px;line-height:1.3;overflow-wrap:anywhere}
a{color:#0058b0}a.more{display:inline-block;padding:10px 0;font-size:16px}a:focus-visible{outline:2px solid;outline-offset:2px}
@media (prefers-color-scheme:dark){body{background:#1c1c1e;color:#f2f2f7}main{border-color:#48484a}p{color:#aeaeb2}a{color:#7ab8ff}}`;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const section = linkSection(q.get("section") ?? "world");
  if (!section || !publicReading()) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const lang = pageLang({ lang: q.get("lang") ?? undefined }, null);
  const t = makeT(lang);
  const w = tellWords(lang);
  const r = await readTell(section, TODAY_ID, t, lang);
  const d = r.kind === "ok" ? tell(r.story, t, lang) : null;
  const to = linkToSend(r.kind === "ok" && r.page ? storyPath(section, r.story.id) : `/day/${section}`, lang);
  const name = xml(t(`sec.${section}` as MsgKey));
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>InvestHepi · ${name}</title><style>${STYLE}</style></head><body><main><p>InvestHepi · ${name}</p>${
    d ? `<h1${d.written === lang ? "" : ` lang="${d.written}"`}>${xml(clip(d.title, 140))}</h1><p>${xml([d.by, d.date].filter(Boolean).join(" "))}</p>` : `<p>${xml(t("sp.down"))}</p>`
  }<a class="more" href="${xml(to)}" target="_blank" rel="noopener">${xml(w.more)}</a></main></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Language": langInfo(lang).locale,
      "Cache-Control": d ? "public, max-age=300, s-maxage=900, stale-while-revalidate=3600" : "public, max-age=60",
    },
  });
}
