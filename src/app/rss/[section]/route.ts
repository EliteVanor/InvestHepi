import { appUrl } from "@/lib/app-url";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { rssFeed } from "@/lib/rss";
import { linkSection } from "@/lib/stories/link";
import { publicReading, sectionBriefing } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

/** GET /rss/world?lang=vi → the section's current story cards. The stored briefing only: no AI, no news fetch. */
export async function GET(req: Request, { params }: { params: Promise<{ section: string }> }) {
  const section = linkSection((await params).section);
  if (!section || !publicReading()) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams.get("lang");
  const want = (isLang(q) ? q : section === "vn" ? "vi" : "en") as LangCode;
  const d = await sectionBriefing(section, want).catch(() => null);
  // No cards (the store refuses, or no AI briefing yet): "try later", so a feed reader keeps what it has.
  if (!d?.stories?.length) return new Response("No stories right now", { status: 503, headers: { "Retry-After": "3600" } });
  const lang = (isLang(d.language) ? d.language : want) as LangCode;
  const t = makeT(lang);
  const body = rssFeed({ base: appUrl() ?? new URL(req.url).origin, section, name: t(`sec.${section}` as MsgKey), lang, t, cards: d.stories, at: d.generatedAt });
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=900" } });
}
