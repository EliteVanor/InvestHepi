/**
 * GET /api/safe/image?lang=vi → the eight signs of a money scam as one tall picture, to send to someone (V_36);
 * `&wide=1` → the same signs in two columns, for the preview of a link to /safe. Nothing about the reader is in it.
 */
import { ImageResponse } from "next/og";
import { ShareFrame } from "@/components/share-frame";
import { appUrl } from "@/lib/app-url";
import { guideIn } from "@/lib/guide/all";
import { SIGNS } from "@/lib/guide/types";
import { isLang } from "@/lib/languages";
import { pageLang } from "@/lib/page-lang";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const lang = pageLang({ lang: new URL(req.url).searchParams.get("lang") ?? undefined }, null);
  const w = guideIn(lang).safe;
  const wide = new URL(req.url).searchParams.get("wide") === "1";
  const cache = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };
  if (wide)
    return new ImageResponse(
      (
        <ShareFrame lang={lang} right="" foot={[w.picFoot, ""]}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 58, lineHeight: 1.1, marginBottom: 20 }}>{w.picTitle}</div>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between" }}>
              {SIGNS.map((s, i) => (
                <div key={s} style={{ display: "flex", width: 512, gap: 14, padding: "9px 0", borderTop: "1px solid #3a3a4a", fontSize: 27, lineHeight: 1.2 }}>
                  <div style={{ width: 24, color: "#ff9f6b", display: "flex", flexShrink: 0 }}>{String(i + 1)}</div>
                  <div style={{ display: "flex", flex: 1 }}>{w.signs[s].short}</div>
                </div>
              ))}
            </div>
          </div>
        </ShareFrame>
      ),
      { width: 1200, height: 630, headers: cache },
    );
  return new ImageResponse(
    (
      <ShareFrame lang={lang} right="" foot={[appUrl() ? `${appUrl()!.replace(/^https?:\/\//, "")}/safe` : "", ""]}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 66, lineHeight: 1.15, marginBottom: 34 }}>{w.picTitle}</div>
          {SIGNS.map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 24, padding: "15px 0", borderTop: "1px solid #3a3a4a", fontSize: 40, lineHeight: 1.2 }}>
              <div style={{ width: 44, color: "#ff9f6b", display: "flex", flexShrink: 0 }}>{String(i + 1)}</div>
              <div style={{ display: "flex", flex: 1 }}>{w.signs[s].short}</div>
            </div>
          ))}
          <div style={{ marginTop: 34, fontSize: 46, color: "#ff9f6b" }}>{w.picFoot}</div>
        </div>
      </ShareFrame>
    ),
    { width: 1080, height: 1350, headers: cache },
  );
}
