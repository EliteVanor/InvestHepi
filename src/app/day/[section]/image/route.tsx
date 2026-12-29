/**
 * V_45: GET /day/<section>/image?lang=vi → the day in one tall picture, for a chat: the big picture (or, without AI, the first
 * headlines and who reported them) and a few numbers, with the date and the address. `&wide=1`: 1200x630, the preview of a link.
 */
import { ImageResponse } from "next/og";
import { symName } from "@/components/labels";
import { ShareFrame, WIDE_ROOM, WIDE_WIDTH } from "@/components/share-frame";
import { PICTURE_CACHE, TALL, TallPicture } from "@/components/tall-picture";
import { dayView } from "@/lib/day-view";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo } from "@/lib/languages";
import { pageLang } from "@/lib/page-lang";
import { linkSection } from "@/lib/stories/link";
import { publicReading } from "@/lib/stories/page";
import { cutTo, sizeFor } from "@/lib/picture-text";
import { dayDigest } from "@/lib/tell/read";
import { tellWords } from "@/lib/tell/words";
import { dayWords } from "@/lib/vn-day-lines";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The world has no day card of its own: the moves people ask about first. */
const WORLD = ["^GSPC", "^STOXX50E", "^N225", "GC=F", "CL=F"];

export async function GET(req: Request, { params }: { params: Promise<{ section: string }> }) {
  const section = linkSection((await params).section);
  const q = new URL(req.url).searchParams;
  const lang = pageLang({ lang: q.get("lang") ?? undefined }, null);
  const t = makeT(lang);
  const [d, numbers] = section && publicReading() ? await Promise.all([dayDigest(section, lang), dayView(section, t, lang)]) : [null, null];
  if (!section || !d) return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const w = tellWords(lang);
  const titles = new Map(d.news.map((n) => [n.id, n.title]));
  const written = !!d.stories?.length;
  const lines = written ? (d.bigPicture?.length ? d.bigPicture : d.stories!.slice(0, 3).map((s) => s.title)) : (d.plainStories ?? []).slice(0, 4).map((s) => `${cutTo(titles.get(s.headId) ?? s.title, 120)} (${s.outlets.slice(0, 2).join(", ")})`);
  const name = t(`sec.${section}` as MsgKey);
  const date = dateFmt(langInfo(lang).locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d.generatedAt));
  const title = `${w.dayTitle}: ${name}`;
  if (q.get("wide") === "1") {
    const first = cutTo(lines[0] ?? "", 130);
    return new ImageResponse(
      (
        <ShareFrame lang={lang} right={title} foot={["", date]}>
          <div style={{ display: "flex", fontSize: sizeFor(first, [58, 48], 1.24, WIDE_WIDTH, WIDE_ROOM * 0.7), lineHeight: 1.24 }}>{first}</div>
        </ShareFrame>
      ),
      { width: 1200, height: 630, headers: PICTURE_CACHE },
    );
  }
  const f = dayWords(t, lang);
  const quotes = [...d.quotes, ...(d.macro ?? [])];
  const moves = numbers
    ? numbers.lines.filter((l) => l.value).slice(0, 4).map((l) => `${l.label}: ${l.value}${l.unit ? ` ${l.unit}` : ""}`)
    : WORLD.flatMap((s) => quotes.find((x) => x.symbol === s && Number.isFinite(x.changePct)) ?? []).map((x) => `${symName(t, x.symbol)}: ${f.move(x.changePct)}`);
  return new ImageResponse(
    (
      <TallPicture
        lang={lang}
        right={name}
        title={w.dayTitle}
        blocks={[
          { lines: lines.map((l) => cutTo(l, 170)) },
          { label: w.numbers, lines: moves },
          { lines: [t(written ? "story.trust" : "plain.trust")], quiet: true },
        ]}
        path={`/day/${section}`}
        date={date}
      />
    ),
    { ...TALL, headers: PICTURE_CACHE },
  );
}
