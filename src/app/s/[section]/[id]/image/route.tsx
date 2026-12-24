/**
 * The share preview of one story: section, headline, outlets and date (Zalo, Facebook, Messenger, X). Read from
 * the store like the page. `v` in the address is the card's version, so a preview can be cached for a day.
 */
import { ImageResponse } from "next/og";
import { ShareFrame } from "@/components/share-frame";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { linkSection } from "@/lib/stories/link";
import { pageLang } from "@/lib/page-lang";
import { publicReading, readStory } from "@/lib/stories/page";
import { clip } from "@/lib/stories/view";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ section: string; id: string }> }) {
  const p = await params;
  const section = linkSection(p.section);
  const lang = pageLang({ lang: new URL(req.url).searchParams.get("lang") ?? undefined }, null);
  const r = section && publicReading() ? await readStory(section, p.id, lang) : { kind: "gone" as const };
  // Nothing to draw: the site's own preview.
  if (!section || r.kind !== "ok") return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const { card } = r.view;
  const t = makeT(lang);
  const title = clip(card.title, 130);
  const date = new Intl.DateTimeFormat(langInfo(lang).locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(card.explainedAt));
  const n = card.outlets.length;
  return new ImageResponse(
    (
      <ShareFrame lang={card.lang} right={t(`sec.${section}` as MsgKey)} foot={[n === 1 ? t("story.outlet1") : t("story.outlets", { n }), date]}>
        <div style={{ display: "flex", fontSize: title.length > 90 ? 52 : title.length > 55 ? 60 : 70, lineHeight: 1.22, letterSpacing: -1 }}>{title}</div>
      </ShareFrame>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
