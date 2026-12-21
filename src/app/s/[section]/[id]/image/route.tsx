/**
 * The share preview of one story: section, headline, outlets and date (Zalo, Facebook, Messenger, X). Read from
 * the store like the page. `v` in the address is the card's version, so a preview can be cached for a day.
 */
import { ImageResponse } from "next/og";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { linkSection } from "@/lib/stories/link";
import { pageLang, publicReading, readStory } from "@/lib/stories/page";
import { clip } from "@/lib/stories/view";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ section: string; id: string }> }) {
  const p = await params;
  const section = linkSection(p.section);
  const lang = pageLang(new URL(req.url).searchParams.get("lang") ?? undefined, null, isLang) as LangCode;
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
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #0b0b0f 0%, #16162a 60%, #24123a 100%)", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="52" height="52" viewBox="0 0 64 64">
              <path d="M10 46 L26 30 L36 38 L54 18" fill="none" stroke="#5e9bff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="54" cy="18" r="5" fill="#fff" />
            </svg>
            <div style={{ fontSize: 36 }}>InvestHepi</div>
          </div>
          <div style={{ color: "#a1a1a6" }}>{t(`sec.${section}` as MsgKey)}</div>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 90 ? 52 : title.length > 55 ? 60 : 70, lineHeight: 1.22, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#c7c7cc" }}>
          <div>{n === 1 ? t("story.outlet1") : t("story.outlets", { n })}</div>
          <div>{date}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
