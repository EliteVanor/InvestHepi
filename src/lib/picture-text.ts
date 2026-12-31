/**
 * V_61: text for the share pictures. The picture library brings a letter font for each language, but has none that works for many
 * signs: "＝", "≥", "₫", "№" or "▲" came out as an empty box, in every language. An emoji is fetched from someone else's server, and
 * when that fails there is no picture at all. So every text of a picture goes through `drawn` (ShareFrame does it), which leaves only
 * signs that were seen to be drawn. Pure.
 */

/** Signs with a plain twin. The wide Japanese and Chinese forms, "№", "℃", "①" and "㈱" have theirs in Unicode (NFKC, below). */
const TWIN: Record<string, string> = { "～": "–", "〜": "–", "≈": "~", "≥": ">=", "≤": "<=", "≠": "!=", "₫": "đ", "₩": "KRW ", "₹": "INR ", "₽": "RUB ", "₿": "BTC ", "✓": "+", "✕": "×", "✗": "×" };
const WIDE = /[＄＋＜＝＞｜￠￡￥￦№℃℉㈱\u2460-\u2473\u2160-\u217f]/gu;
/** Symbols (Unicode class S) that the picture's letters have; seen on Dec 29 2026 with every sign drawn alone. */
const DRAWN = "$+<=>^`|~¢£¤¥¦¨¬¯°±´¸×÷€−←↑→↓";
const EMOJI = /[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}\u200d\u20e3\ufe0e\ufe0f]/gu;
/** Up and down marks: before a number they say its direction, and in Japanese "▲3%" is a fall. Anywhere else they are bullets. */
const MARK = /([▲△▼▽])\s?(?=[+\-−]?\d)/gu;

export function drawn(text: string, lang = ""): string {
  const s = text
    .replace(MARK, (_, m: string) => (lang === "ja" && "▲△".includes(m) ? "−" : "▲△".includes(m) ? "↑" : "↓"))
    .replace(WIDE, (c) => c.normalize("NFKC"))
    .replace(EMOJI, "")
    .replace(/\p{S}/gu, (c) => (DRAWN.includes(c) ? c : (TWIN[c] ?? "•")));
  // What was taken out leaves no gap behind.
  return s === text ? s : s.replace(/ {2,}/g, " ").trim();
}

/** Chinese, Japanese and Korean letters are as wide as they are high, the others about half. In widths of a usual letter. */
const WIDE_LETTER = /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/;
const EM = 0.54;
export const letters = (s: string) => [...s].reduce((a, c) => a + (WIDE_LETTER.test(c) ? 1 / EM : 1), 0);

/** Height of a text in a picture. Words do not break, so a line is never full: 7% is lost. */
export const heightOf = (s: string, size: number, lead: number, width: number) => Math.ceil((letters(s) * EM * size * 1.07) / width) * size * lead;

/** The largest of `sizes` at which the text stays under `room`, else the smallest. */
export const sizeFor = (s: string, sizes: number[], lead: number, width: number, room: number) => sizes.find((x) => heightOf(s, x, lead, width) <= room) ?? sizes[sizes.length - 1];

/** `max` counted in usual letters: 130 Chinese signs need the room of 240 English ones, and ran over the edge. */
export function cutTo(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (letters(t) <= max) return t;
  let cut = "";
  let n = 1; // the "…"
  for (const c of t) {
    n += letters(c);
    if (n > max) break;
    cut += c;
  }
  const space = cut.lastIndexOf(" ");
  return `${(space > cut.length * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.、，]+$/, "")}…`;
}
