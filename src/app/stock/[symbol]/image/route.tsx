/** The picture chat apps show for a company's page: its name and what it does. No price: a preview is fetched by machines and kept for days. */
import { ImageResponse } from "next/og";
import { ShareFrame, WIDE_ROOM, WIDE_WIDTH } from "@/components/share-frame";
import { WHAT } from "@/lib/stock/industries";
import { symbolFrom } from "@/lib/stock/path";
import { whoIs } from "@/lib/stock/who";
import { STOCK_WORDS } from "@/lib/stock/words";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { cutTo, sizeFor } from "@/lib/picture-text";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ symbol: string }> }) {
  const lang = pageLang({ lang: new URL(req.url).searchParams.get("lang") ?? undefined }, null);
  const r = publicReading() ? await whoIs(symbolFrom((await params).symbol), () => false) : null;
  // Nothing we know by ourselves: the site's own preview.
  if (r?.kind !== "ok") return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const it = r.who;
  const w = STOCK_WORDS[lang];
  const name = cutTo(it.name, 60);
  const what = it.kind === "market" ? w.market : it.kind === "fund" ? w.fund : it.industry ? WHAT[lang][it.industry][1] : "";
  return new ImageResponse(
    (
      <ShareFrame lang={lang} right={it.symbol.replace(/\.VN$/, "")} foot={[`${w.why}`, it.floor ?? ""]}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: sizeFor(name, [96, 72], 1.15, WIDE_WIDTH, WIDE_ROOM * 0.45), lineHeight: 1.15, letterSpacing: -1 }}>{name}</div>
          <div style={{ display: "flex", fontSize: 40, lineHeight: 1.35, color: "#c7c7cc" }}>{what}</div>
        </div>
      </ShareFrame>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
