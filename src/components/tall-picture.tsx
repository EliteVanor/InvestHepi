/**
 * V_45: a 1080 by 1350 picture with real sentences on it, to send in a chat (the day, a story in large words). The text decides
 * its own size: the largest that fits, never under what a phone shows legibly, and then the last lines go. Drawn by next/og.
 */
import { appUrl } from "@/lib/app-url";
import { ShareFrame } from "./share-frame";

export interface PictureBlock {
  label?: string;
  lines: string[];
  /** Smaller and grey: a source, a note. */
  quiet?: boolean;
}
export const TALL = { width: 1080, height: 1350 };
export const PICTURE_CACHE = { "Cache-Control": "public, max-age=900, s-maxage=3600" };
const WIDTH = TALL.width - 2 * 72;
/** What is left between the logo and the foot. */
const ROOM = TALL.height - 2 * 64 - 52 - 36 - 60;
/** The body size on the picture; a phone shows it at about a third, so 34 reads like 12. */
const SIZES = [46, 43, 40, 37, 34];

/** Chinese, Japanese and Korean letters are as wide as they are high, the others about half. */
const widthOf = (s: string, size: number) => [...s].reduce((a, c) => a + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : 0.54), 0) * size;
/** Words do not break, so a line is never full: 7% is lost. */
const heightOf = (s: string, size: number, lead = 1.34, width = WIDTH) => Math.ceil((widthOf(s, size) * 1.07) / width) * size * lead;

/** The largest size at which everything fits; at the smallest, lines go from the end of the longest list until it does. Pure. */
export function fitPicture(title: string, blocks: PictureBlock[]): { size: number; blocks: PictureBlock[] } {
  const total = (size: number, list: PictureBlock[]) =>
    heightOf(title, size * 1.4, 1.2) + list.reduce((a, b) => a + 34 + (b.label ? size * 0.8 * 1.3 + 8 : 0) + b.lines.reduce((x, l) => x + heightOf(l, b.quiet ? size * 0.8 : size) + 12, 0), 0);
  for (const size of SIZES) if (total(size, blocks) <= ROOM) return { size, blocks };
  const list = blocks.map((b) => ({ ...b, lines: [...b.lines] }));
  const size = SIZES[SIZES.length - 1];
  while (total(size, list) > ROOM) {
    const long = list.reduce((a, b) => (b.lines.length > a.lines.length ? b : a));
    if (long.lines.length < 2) break;
    long.lines.pop();
  }
  return { size, blocks: list };
}

export function TallPicture({ lang, right, title, blocks: all, path, date }: { lang: string; right: string; title: string; blocks: PictureBlock[]; path: string; date: string }) {
  const { size, blocks } = fitPicture(title, all.filter((b) => b.lines.length));
  return (
    <ShareFrame lang={lang} right={right} foot={[appUrl() ? `${appUrl()!.replace(/^https?:\/\//, "")}${path}` : "", date]}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", padding: "24px 0" }}>
        <div style={{ display: "flex", fontSize: size * 1.4, lineHeight: 1.2 }}>{title}</div>
        {blocks.map((b, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", marginTop: 34 }}>
            {b.label ? <div style={{ display: "flex", fontSize: size * 0.8, color: "#8fb8ff", marginBottom: 8 }}>{b.label}</div> : null}
            {b.lines.map((l, j) => (
              <div key={j} style={{ display: "flex", fontSize: b.quiet ? size * 0.8 : size, lineHeight: 1.34, marginBottom: 12, color: b.quiet ? "#c7c7cc" : "#fff" }}>
                {l}
              </div>
            ))}
          </div>
        ))}
      </div>
    </ShareFrame>
  );
}
