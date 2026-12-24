/**
 * GET /api/track/image?section=world&view=pre&lang=vi → a shared section's record as a picture (V_34). The hit rate
 * never travels alone: the sample size, the likely range and "always up" on the same days are on it. Up/down calls,
 * one kind of call at a time, as in the track record sheet. One store read, then cached for an hour.
 */
import { ImageResponse } from "next/og";
import { ShareFrame } from "@/components/share-frame";
import { makeT, type MsgKey } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { linkSection } from "@/lib/stories/link";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { withMemo } from "@/lib/store";
import { computeStats, loadCalls, SHARED_CALLS } from "@/lib/track";
import { CATEGORIES, EARLY_CALLS, type Category } from "@/lib/track-view";

export const dynamic = "force-dynamic";

const KIND = { pre: "pred.pre", mid: "pred.mid", week: "track.cat.week" } as const satisfies Record<Category, MsgKey>;

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const section = linkSection(p.get("section"));
  const view = CATEGORIES.find((c) => c === p.get("view"));
  if (!section || !view || !publicReading()) return Response.json({ error: "bad request" }, { status: 400 });
  const lang = pageLang({ lang: p.get("lang") ?? undefined }, null);
  const d = computeStats(await withMemo(() => loadCalls(SHARED_CALLS[section])).catch(() => [])).categories[view].direction;
  if (d.rate == null || d.low == null || d.high == null) return Response.json({ error: "nothing graded" }, { status: 404 });
  const t = makeT(lang);
  const pct = (x: number | null) => (x == null ? "–" : `${Math.round(x * 100)}%`);
  const date = new Intl.DateTimeFormat(langInfo(lang).locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date());
  const box = (big: string, label: string, small: string) => (
    <div style={{ display: "flex", flexDirection: "column", width: 510 }}>
      <div style={{ fontSize: 120, lineHeight: 1, letterSpacing: -4 }}>{big}</div>
      <div style={{ marginTop: 14, fontSize: 30, lineHeight: 1.3 }}>{label}</div>
      <div style={{ marginTop: 6, fontSize: 26, color: "#a1a1a6" }}>{small}</div>
    </div>
  );
  return new ImageResponse(
    (
      <ShareFrame lang={lang} right={`${t(`sec.${section}` as MsgKey)} · ${t(KIND[view])}`} foot={[d.n < EARLY_CALLS ? t("track.early") : t("track.title"), date]}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {box(pct(d.rate), t("track.dirRateDays", { n: d.calls, days: d.n }), t("track.likely", { lo: Math.round(d.low * 100), hi: Math.round(d.high * 100) }))}
          {box(pct(d.base), t("track.alwaysUp"), "")}
        </div>
      </ShareFrame>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" } },
  );
}
