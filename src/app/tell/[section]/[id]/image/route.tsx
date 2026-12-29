/** V_45: GET /tell/<section>/<id>/image?lang=vi → a story in large words as one tall picture, for a parent's chat. Nothing about the sender is in it. */
import { ImageResponse } from "next/og";
import { PICTURE_CACHE, TALL, TallPicture } from "@/components/tall-picture";
import { makeT, type MsgKey } from "@/lib/i18n";
import { pageLang } from "@/lib/page-lang";
import { linkSection, STORY_ID_RE } from "@/lib/stories/link";
import { publicReading } from "@/lib/stories/page";
import { cutTo } from "@/lib/picture-text";
import { firstSentences, tell } from "@/lib/tell/make";
import { readTell } from "@/lib/tell/read";
import { tellWords } from "@/lib/tell/words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request, { params }: { params: Promise<{ section: string; id: string }> }) {
  const p = await params;
  const section = linkSection(p.section);
  const lang = pageLang({ lang: new URL(req.url).searchParams.get("lang") ?? undefined }, null);
  const t = makeT(lang);
  const r = section && STORY_ID_RE.test(p.id) && publicReading() ? await readTell(section, p.id, t, lang) : null;
  if (!section || r?.kind !== "ok") return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const w = tellWords(lang);
  const d = tell(r.story, t, lang);
  return new ImageResponse(
    (
      <TallPicture
        lang={lang}
        right={t(`sec.${section}` as MsgKey)}
        title={cutTo(d.title, 150)}
        blocks={[
          { label: w.happened, lines: d.explained ? [cutTo(firstSentences(d.what[0], d.written, 100), 260)] : [w.only] },
          { label: w.home, lines: d.home },
          { lines: [d.by, w.scam].filter(Boolean), quiet: true },
        ]}
        path="/safe"
        date={d.date}
      />
    ),
    { ...TALL, headers: PICTURE_CACHE },
  );
}
