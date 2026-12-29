/** V_49: GET /week/<date>/image?lang=vi → the week in one tall picture, for a chat. `&wide=1`: 1200x630, the preview of a link. */
import { ImageResponse } from "next/og";
import { ShareFrame } from "@/components/share-frame";
import { PICTURE_CACHE, TALL, TallPicture } from "@/components/tall-picture";
import { makeT, type MsgKey } from "@/lib/i18n";
import { addDays } from "@/lib/markets";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { cutTo } from "@/lib/picture-text";
import { weekPath } from "@/lib/week/path";
import { weekData, weekOr } from "@/lib/week/read";
import { weekFormat, weekMoves, weekShort } from "@/lib/week/view";
import { WEEK_WORDS } from "@/lib/week/words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const q = new URL(req.url).searchParams;
  const lang = pageLang({ lang: q.get("lang") ?? undefined }, null);
  const monday = publicReading() ? weekOr((await params).date) : null;
  const d = monday && (await weekData(monday, lang));
  const moves = d ? weekMoves(d, lang) : [];
  if (!d || !moves.length) return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const t = makeT(lang);
  const w = WEEK_WORDS[lang];
  const date = weekFormat(lang).range(monday, addDays(monday, 6));
  const short = weekShort(d, lang);
  if (q.get("wide") === "1")
    return new ImageResponse(
      (
        <ShareFrame lang={lang} right={w.title} foot={["", date]}>
          <div style={{ display: "flex", fontSize: 54, lineHeight: 1.26 }}>{cutTo(short[0] ?? moves[0], 130)}</div>
        </ShareFrame>
      ),
      { width: 1200, height: 630, headers: PICTURE_CACHE },
    );
  // The first line of each section, or without them the title of its longest story.
  const told = d.lines.length ? d.lines.map((s) => s.lines[0]) : d.stories.map((s) => `${t(`sec.${s.section}` as MsgKey)}: ${s.list[0].title}`);
  return new ImageResponse(
    (
      <TallPicture
        lang={lang}
        right={date}
        title={w.title}
        blocks={[{ lines: short }, ...(d.lines.length ? [{ lines: [w.byAi], quiet: true }] : []), { lines: [...new Set(told)].map((l) => cutTo(l, 170)) }, { label: w.numbers, lines: moves }]}
        path={weekPath(lang, monday).split("?")[0]}
        date=""
      />
    ),
    { ...TALL, headers: PICTURE_CACHE },
  );
}
