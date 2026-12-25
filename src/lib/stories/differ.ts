/**
 * V_48: "Reports give different numbers". Outlets that tell one story sometimes give different figures for the same thing: 12 dead and
 * 15 dead, up 8% and up 4%, the first rise since 2023 and since 2024. Code finds them in the headlines and shows who said what, word for
 * word, with the hour. It does not say who is right: the later report may only be newer. No AI. Pure.
 *
 * A wrong pair is worse than none, so two figures are "the same thing" only when
 *   - they count the same (dead, hurt, %, points, dollars, a noun) and what stands around them agrees: the two words before, or the word
 *     before and the one after (`sameThing`);
 *   - the headlines do not name different places or different names (two events of one kind can stand in one story);
 *   - rounding does not explain it: "gần 14.000 tỷ" and "13.850 tỷ", "nearly half" and "45%" agree.
 * Read by hand on 685 groups of headlines from 27 recorded days: scripts/v19/differ.ts holds what was found.
 */
import type { NewsItem } from "../types";
import { detectLang } from "./cluster";
import { namedIn } from "./thread";

export interface Said {
  source: string;
  link: string;
  at: string;
  /** The piece of the headline that holds the figure, as the outlet wrote it. */
  words: string;
  /** The language of `words`. */
  lang: "en" | "vi";
}
/** Who said what about one thing, the newest first; two figures at least. */
export type Differ = Said[];
export const MOST_SAID = 3;

const UP = "rise|rises|rose|rising|jump|jumps|jumped|gain|gains|gained|climb|climbs|climbed|rally|rallies|rallied|surge|surges|surged|soar|soars|soared|up|higher|tăng";
const DOWN = "fall|falls|fell|falling|drop|drops|dropped|slide|slides|slid|slump|slumps|slumped|sink|sinks|sank|plunge|plunges|plunged|tumble|tumbles|tumbled|down|lower|lose|loses|lost|slip|slips|slipped|giảm|mất|sụt|rơi";
const MOVES = new Map([...UP.split("|").map((w) => [w, "↑"] as const), ...DOWN.split("|").map((w) => [w, "↓"] as const)]);
/** Said of a figure that was rounded. "At least" is no rounding: the outlet counted that many. */
const ABOUT = new Set("about around nearly almost roughly some over than approximately hơn gần khoảng trên dưới xấp xỉ ngót".split(" "));
const SKIP = new Set("a an the of to in on for and by at with from as is are was were be has have had more another least up_to new just only its their his her that this it không ít nhất thêm tới đến đạt lên xuống còn mức với và của là có đã sẽ được bị các những một trong tại ở vào khi".split(" "));
/** "Falls to 5": a level. "Falls 5": a change. */
const TO = new Set("to at còn lên xuống mức tới đến đạt".split(" "));
const DEAD = /^(dead|killed|die|dies|died|deaths?|kills?|fatalities|chết|tử vong|thiệt mạng)$/;
const HURT = /^(injured|hurt|wounded|injures|injuries|wounds|bị thương)$/;
const LOST = /^(missing|mất tích)$/;
const TOLL = new Set(["dead", "hurt", "lost"]);
/** Dead and hurt are counted up over the hours, missing people both ways: a newer count is news and corrects nothing. */
export const onlyNewer = (old: Figure, now: Figure) => old.unit === "lost" || (TOLL.has(old.unit) && now.value > old.value);
const PEOPLE = /^(people|persons?|others|civilians|soldiers|workers|children|passengers|người|công nhân|học sinh|hành khách)$/;
const SMALL: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9, mười: 10 };
const TIMES: Record<string, number> = { thousand: 1e3, k: 1e3, million: 1e6, mln: 1e6, m: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, tn: 1e12, nghìn: 1e3, ngàn: 1e3, triệu: 1e6, tỷ: 1e9, tỉ: 1e9 };
const MONEY: Record<string, string> = { "$": "usd", "us$": "usd", "€": "eur", "£": "gbp", "¥": "jpy", "₹": "inr", rs: "inr", usd: "usd", đô: "usd", dollars: "usd", đồng: "vnd", euro: "eur", euros: "eur" };

const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

const MONEYS = new Set(Object.values(MONEY));

export interface Figure {
  value: number;
  /** The size of the last digit that says something: 1000 for 14.000, 0.1 for 5.3, 1 for 137. */
  digit: number;
  about: boolean;
  unit: string;
  /** The words before, the nearest first, and after. */
  before: string[];
  after: string[];
  words: string;
}

const TOKEN = /(?:us\$|[$€£¥₹])?\d+(?:[.,]\d+)*(?:%|(?:bn|mln|tn|[kmb])(?![\p{L}\d]))?|[\p{L}\p{M}]+(?:[-&][\p{L}\p{M}\d]+)*|[^\s\p{L}\d]/giu;
/** "1.700" and "1,700" are 1700, "4,3" is 4.3. In English "1.700" cannot be a thousand; in Vietnamese "3,790" is written both ways. */
function numberOf(s: string, decimal = false): { value: number; digit: number } | null {
  const parts = s.split(/[.,]/);
  const thousands = !(decimal && parts.length === 2) && parts.length > 1 && parts.slice(1).every((p) => p.length === 3) && parts[0] !== "0";
  const mixed = parts.length > 2 && !thousands;
  if (mixed && !parts.slice(1, -1).every((p) => p.length === 3)) return null;
  const whole = thousands ? parts.join("") : parts.length > 1 ? parts.slice(0, -1).join("") : parts[0];
  const dec = thousands || parts.length === 1 ? "" : parts[parts.length - 1];
  const value = Number(dec ? `${whole}.${dec}` : whole);
  const zeros = dec ? 0 : Math.min((/0+$/.exec(whole)?.[0].length ?? 0), whole.length - 1);
  return Number.isFinite(value) ? { value, digit: dec ? 1 / 10 ** dec.length : 10 ** zeros } : null;
}
const norm = (w: string) => {
  const l = w.toLowerCase();
  return MOVES.get(l) ?? l.replace(/(?<=[a-z]{3})(ies|es|s|ed|ing)$/, "");
};

/** Every figure of a headline, with what it counts. */
export function figuresOf(title: string): Figure[] {
  // Two words of Vietnamese that are one here; dates, times, quarters and ranges are no figures.
  const own = title.normalize("NFC");
  const out0 = (m: string) => "·".repeat(m.length);
  const text = own
    .replace(/thiệt mạng|tử vong|bị thương|mất tích/giu, (m) => m.replace(" ", "_"))
    .replace(/(?<![\d.,])\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?(?![\d%])/g, out0)
    .replace(/\d+(?:[.,]\d+)*%?\s?[-–]\s?\d+(?:[.,]\d+)*%?/g, out0)
    .replace(/\b[A-Z]{1,5}\d+\b|\b\d{1,2}(?::\d{2}|h\d{0,2}|(?:st|nd|rd|th))\b/g, out0)
    .replace(/\b(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.?\s\d{1,2}(?!\d|[.,]\d)/gi, out0)
    // "Top 30", "phiên thứ 3", "No. 2": a place in a row, not a count.
    .replace(/(?<!\p{L})(top|thứ|số|lần|no\.?|phase|part|quý|day|week|kỳ)\s\d+/giu, out0);
  const all = [...text.matchAll(TOKEN)].map((m) => ({ w: m[0], at: m.index, end: m.index + m[0].length }));
  const cut = (from: number, to: number) => own.slice(toks[from].at, toks[to].end);
  // "thiệt_mạng" comes in three pieces: one word again.
  const toks: typeof all = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i + 1]?.w === "_") toks.push({ w: `${all[i].w} ${all[i + 2].w}`, at: all[i].at, end: all[(i += 2)].end });
    else toks.push(all[i]);
  }
  const word = (t?: { w: string }) => !!t && /^\p{L}/u.test(t.w);
  const out: Figure[] = [];
  for (let i = 0; i < toks.length; i++) {
    const low = toks[i].w.toLowerCase();
    const small = SMALL[low];
    const m = /^(us\$|[$€£¥₹])?(\d[\d.,]*)(%|bn|mln|tn|[kmb])?$/i.exec(low);
    if (!m && small === undefined) continue;
    const n = m ? numberOf(m[2], m[3] === "%" || /^percent$/i.test(toks[i + 1]?.w ?? "") || (/^(million|billion|trillion|bn|mln|tn|[mb])$/i.test(m[3] ?? toks[i + 1]?.w ?? "") && m[2].includes("."))) : { value: small, digit: 1 };
    if (!n) continue;
    let end = i;
    let times = m?.[3] && m[3] !== "%" ? TIMES[m[3]] : 1;
    let unit = m?.[3] === "%" ? "%" : m?.[1] ? MONEY[m[1]] : "";
    const next = () => toks[end + 1]?.w.toLowerCase() ?? "";
    while (m && TIMES[next()] && next().length > 1) times *= TIMES[toks[++end].w.toLowerCase()];
    if (m && !unit && (next() === "percent" || (next() === "phần" && toks[end + 2]?.w === "trăm"))) (unit = "%"), (end += next() === "percent" ? 1 : 2);
    if (m && MONEY[next()]) (unit = MONEY[next()]), end++;
    if (toks[i - 1] && /^rs$/i.test(toks[i - 1].w)) unit = "inr";
    if (m && !unit && /^(points?|điểm)$/.test(next())) (unit = "points"), end++;
    // A year, or a number nobody counts with.
    const year = m && !unit && times === 1 && /^(19|20)\d\d$/.test(m[2]);
    const before: string[] = [];
    let about = false;
    let level = false;
    let first = i;
    for (let k = i - 1; k >= 0 && word(toks[k]); k--) {
      const w = toks[k].w.toLowerCase();
      if (before.length === 0 && ABOUT.has(w)) about = true;
      if (before.length === 0 && TO.has(w) && toks[k + 1].w.toLowerCase() !== "least") level = true;
      first = k;
      if (!ABOUT.has(w) && !SKIP.has(w)) before.push(norm(w));
      // Vietnamese writes a word in two pieces: "trung tâm giảm", not "tâm giảm".
      if (before.length === 2 && VI.test(toks[k].w) && k > 0 && word(toks[k - 1]) && /^\p{Ll}/u.test(toks[k].w)) first = k - 1;
      if (before.length === 2) {
        // All of a name: "Lào Cai", not "Cai".
        while (first > 0 && /^\p{Lu}/u.test(toks[first].w) && word(toks[first - 1]) && /^\p{Lu}/u.test(toks[first - 1].w)) first--;
        break;
      }
    }
    const after: string[] = [];
    let last = end;
    for (let k = end + 1; k < toks.length && word(toks[k]) && after.length < 3; k++) {
      const w = toks[k].w.toLowerCase();
      if (SKIP.has(w)) continue;
      after.push(norm(w));
      if (!unit && k <= end + 2) last = k;
    }
    if (year) {
      if (/^(since|từ)$/.test(toks[i - 1]?.w.toLowerCase() ?? "") || (/^năm$/i.test(toks[i - 1]?.w ?? "") && /^từ$/i.test(toks[i - 2]?.w ?? ""))) out.push({ value: n.value, digit: 1, about: false, unit: "since", before: [], after: [], words: cut(Math.max(0, i - (toks[i - 1].w.toLowerCase() === "năm" ? 2 : 1)), i) });
      continue;
    }
    // Only up to the next mark: in "kills four, injures 20" the four are dead.
    const near: string[] = [], left: string[] = [];
    for (let k = end + 1; k < toks.length && word(toks[k]) && near.length < 4; k++) near.push(toks[k].w.toLowerCase());
    for (let k = i - 1; k >= 0 && word(toks[k]) && left.length < 3; k--) left.push(toks[k].w.toLowerCase());
    if (!unit) {
      const people = near.findIndex((w) => DEAD.test(w) || HURT.test(w) || LOST.test(w));
      // "12 people killed", "12 dead"; "kills 12", "làm 12 người chết".
      const what = people >= 0 && (people === 0 || near.slice(0, people).some((w) => PEOPLE.test(w)) || people === 1) ? near[people] : left.find((w) => /^(kills?|killed|injur(es|ed)|wounds)$/.test(w));
      if (what) unit = DEAD.test(what) ? "dead" : HURT.test(what) ? "hurt" : "lost";
      if (what && people >= 0) last = end + 1 + people;
    }
    if (small !== undefined && !/^(dead|hurt|lost)$/.test(unit)) continue;
    if (!unit) {
      // A plain count: what is counted is the noun after it.
      if (!after.length) continue;
      unit = `n:${after[0]}`;
    }
    out.push({ value: n.value * times, digit: n.digit * times, about, unit: level && !TOLL.has(unit) ? `${unit} to` : unit, before, after: unit.startsWith("n:") ? after.slice(1) : after, words: cut(first, last) });
  }
  return out;
}
/** Rounding explains the difference, or there is none. */
export function agree(a: Figure, b: Figure): boolean {
  if (a.value === b.value) return true;
  const gap = Math.abs(a.value - b.value);
  const big = Math.max(a.value, b.value);
  if ((a.about || b.about) && gap <= big * 0.1) return true;
  if (a.unit === "since" || (TOLL.has(a.unit) && big < 100)) return false;
  // Too little to matter, a rounded copy (137 for 137,5, 5.02% for 5.024%), or a round number that stands for this one.
  const rough = Math.max(a.digit, b.digit);
  return gap < big * 0.01 || (rough > Math.min(a.digit, b.digit) && gap < (rough > 1 && rough >= big / 100 ? rough / 2 : rough));
}
/** The price of one deal, or one fine: a single sum in each headline, about the same subject. */
const DEAL = /(?<!\p{L})(buys?|bought|acquires?|acquisition|deal|takeover|merger|bid|stake|fined?|settle(s|ment)?|ipo|mua|thâu tóm|phạt|thương vụ)(?!\p{L})/iu;
const oneSum = (all: Figure[], unit: string) => all.filter((f) => f.unit.startsWith(unit)).length === 1;

/** Do two figures count the same thing? */
export function sameThing(a: Figure, b: Figure): boolean {
  if (a.unit !== b.unit) return false;
  if (TOLL.has(a.unit) || a.unit === "since") return true;
  const same = (x?: string, y?: string) => !!x && x === y;
  const before = same(a.before[0], b.before[0]);
  return (before && same(a.before[1], b.before[1])) || (before && same(a.after[0], b.after[0])) || (a.unit.startsWith("n:") && same(a.after[0], b.after[0]) && same(a.after[1], b.after[1]));
}

/** Two sets of names that share none: another place, another company. */
export const apart = (a: Set<string>, b: Set<string>) => a.size > 0 && b.size > 0 && ![...a].some((x) => b.has(x));
/** The figures of some texts without those that contradict each other there ("from 3% to 4%"): which one is meant cannot be known. */
export function clearFigures(parts: string[]): Figure[] {
  const all = parts.flatMap(figuresOf);
  return all.filter((f) => !all.some((g) => g !== f && sameThing(f, g) && !agree(f, g)));
}
/** How far a price or an index went: it changes all day and corrects nothing. */
export const isMove = (f: Figure) => f.before.some((w) => w === "↑" || w === "↓") && (f.unit.startsWith("%") || f.unit.startsWith("points") || [...MONEYS].some((m) => f.unit.startsWith(m)));

/** The first thing the members of one story give different figures for, or null. Members: the newest first. */
export function differOf(members: Pick<NewsItem, "title" | "titleOrig" | "source" | "link" | "publishedAt">[]): Differ | null {
  const told = members.map((m) => {
    const title = m.titleOrig ?? m.title;
    const lang = detectLang(title);
    const all = figuresOf(title);
    return { m, title, lang, all, codes: new Set([...title.matchAll(/\((?:[A-Za-z ]+:\s?)?([A-Z][A-Z0-9.]{0,5})\)/g)].map((c) => c[1])), names: namedIn(title, lang), figures: clearFigures([title]) };
  });
  for (const [i, x] of told.entries())
    for (const f of x.figures) {
      const others = told.slice(i + 1).flatMap((y) => {
        if (y.m.source === x.m.source || y.lang !== x.lang || apart(x.names.p, y.names.p) || apart(x.names.n, y.names.n) || apart(x.codes, y.codes)) return [];
        // "Huế khởi tố 4 bị can vụ hối lộ, 11 bị can vụ mua dâm" says 11 as well.
        if (y.all.some((g) => g.unit === f.unit && agree(f, g)) && y.all.some((g) => g.unit === f.unit && !agree(f, g))) return [];
        const deal = MONEYS.has(f.unit) && DEAL.test(x.title) && DEAL.test(y.title) && [...x.names.n].some((n) => y.names.n.has(n)) && oneSum(x.all, f.unit) && oneSum(y.all, f.unit);
        const g = y.figures.find((g) => sameThing(f, g) || (deal && g.unit === f.unit && Math.max(f.value, g.value) < 2 * Math.min(f.value, g.value)));
        return g ? [{ y, g }] : [];
      });
      if (!others.some((o) => !agree(f, o.g))) continue;
      const said: { source: string; f: Figure; as: Said }[] = [{ source: x.m.source, f, as: { source: x.m.source, link: x.m.link, at: x.m.publishedAt, words: f.words, lang: x.lang } }];
      // One outlet for each figure: the newest that gave it.
      for (const { y, g } of others) if (said.length < MOST_SAID && !said.some((s) => s.source === y.m.source || agree(s.f, g))) said.push({ source: y.m.source, f: g, as: { source: y.m.source, link: y.m.link, at: y.m.publishedAt, words: g.words, lang: y.lang } });
      if (said.length > 1) return said.map((s) => s.as);
    }
  return null;
}

/** A card or a plain story with what its reports disagree on now. Without its reports it keeps what it had. */
export function withDiffer<T extends { differ?: Differ }>(story: T, members: NewsItem[] | undefined): T {
  if (!members?.length) return story;
  const { differ: _, ...rest } = story;
  const differ = differOf([...members].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)));
  return (differ ? { ...rest, differ } : rest) as T;
}
