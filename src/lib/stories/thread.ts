/**
 * V_47: is a story of today the next step of a story from an earlier day? By code only, from what the outlets wrote in their
 * headlines. Pure and browser-safe: the server uses it to build threads, the page to follow a story on the device while nothing is
 * stored. A wrong link is worse than none, so a doubtful pair is no pair.
 *
 * The rule, set on 27 recorded days between Nov 20 and Dec 24 2026 (scripts/v19/story-threads.ts holds pairs that were read by hand). On days it had
 * not seen, 8 of 71 links were wrong, and after a repair 4 of 21. So it is strict, and the pages say that code makes the link:
 *   - words that stand in the news every week (thread-words.ts) say nothing about which event it is, and weigh nothing;
 *   - a rare name (a company, a person, a ship: not a place) weighs NAME, a rare word 1, and a word for the kind of event ("merger",
 *     "recall") KIND. Two headlines with a name in common need ENOUGH, of which at least 1 beside the names. Without a name they need
 *     ENOUGH_NO_NAME, of which 3 rare words, or nearly the same headline. What they share must be a fair part of the shorter one;
 *   - two headlines that name different places ("Missouri sues TikTok", "Michigan sues TikTok"), or different names and none in common,
 *     are two events, unless they are nearly word for word the same;
 *   - a report that comes back every day or week (prices, forecasts, "the week ahead", a company's results) never starts or joins one.
 */
import type { NewsItem } from "../types";
import { detectLang } from "./cluster";
import { EVERYDAY_EN, EVERYDAY_VI, KIND_EN, KIND_VI, PLACES_EN, PLACES_VI, ROUTINE, SMALL_VI, TITLES_VI } from "./thread-words";

export type ThreadLang = "en" | "vi";
/** What a story is recognized by. `n`: names, `w`: other rare words, `p`: places. Short enough to keep for 30 days. */
export interface Sign {
  lang: ThreadLang;
  n: string[];
  w: string[];
  p?: string[];
}

export const NAME = 1.5;
export const KIND = 0.5;
export const ENOUGH = 3.5;
export const ENOUGH_NO_NAME = 4;
export const MIN_SHARE = 0.6;
/** Without a name in common: Vietnamese official headlines are made of set phrases ("chấp thuận chủ trương đầu tư dự án"), so only nearly the same headline counts, measured on the longer one. */
export const MIN_SHARE_NO_NAME_VI = 0.8;
/** "Rocket Lab (NASDAQ: RKLB)": the code is the company once more, not a second thing in common. */
const TICKER = /\((?:[\p{L} ]{2,12}:\s?)?[A-Z0-9][A-Z0-9.]{0,5}\)/gu;
const MOST_KINDS = 3;
const MOST_TITLES = 4;
const MOST_NAMES = 8;
const MOST_WORDS = 14;

const plainTitle = (t: string) => t.normalize("NFC").replace(TICKER, " ");
const tokens = (title: string) => title.normalize("NFC").replace(/[’']s(?!\p{L})/gu, "").split(/[^\p{L}\p{N}&]+/u).filter(Boolean);
const capital = (w: string) => /^\p{Lu}/u.test(w);
/** One form for "sue", "sues", "sued" and "suing": good enough to compare two headlines, never shown. */
export const stem = (w: string) => w.toLowerCase().replace(/ies$/, "y").replace(/(ing|ed|es|s|e)$/, "");

const everydayEn = new Set(EVERYDAY_EN.split(" ").map(stem));
const placesEn = new Set(PLACES_EN.split(" ").map(stem));
const kinds = new Set([...KIND_EN.split(" ").map(stem), ...KIND_VI.split("|")]);
const everydayVi = new Set(EVERYDAY_VI.split("|"));
const placesVi = new Set(PLACES_VI.split("|"));
const smallVi = new Set(SMALL_VI.split(" "));
const titlesVi = new Set(TITLES_VI.split(" "));

/** One syllable as Vietnamese writes it. "Doanh" at the start of a sentence is a word, "Viettel" and "Oracle" are names. */
const SYLLABLE = /^(ngh|ch|gh|gi|kh|ng|nh|ph|qu|th|tr|[bcdđghklmnprstvx])?[aăâeêioôơuưyàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]{1,3}(ch|ng|nh|[cmnpt])?$/;

/** "Trump Media Shareholders Approve Merger": when nearly every word has a capital, capitals say nothing. */
function titleCase(words: string[]): boolean {
  const long = words.slice(1).filter((w) => w.length > 3 && !/^\d/.test(w));
  return long.length > 0 && long.filter(capital).length / long.length > 0.6;
}

function english(title: string, names: Set<string>, words: Set<string>, places: Set<string>) {
  const loud = titleCase(tokens(title));
  const rare = (w: string) => w.length > 2 && !/^\d/.test(w) && !everydayEn.has(stem(w));
  for (const part of title.split(/[.!?:;|–—]+(?=\s|$)|\s-\s/u)) {
    const all = tokens(part);
    const named = (i: number) => i < all.length && rare(all[i]) && !placesEn.has(stem(all[i])) && !kinds.has(stem(all[i])) && capital(all[i]);
    for (let i = 0; i < all.length; i++) {
      if (!rare(all[i])) continue;
      if (capital(all[i]) && placesEn.has(stem(all[i]))) places.add(stem(all[i]));
      // Words with capitals next to each other are one name: "Mike Tyson" is one thing in common, not two.
      let end = i;
      while (named(end) && (!loud || /^\p{Lu}{3,}$/u.test(all[end]))) end++;
      // The first word of a sentence has a capital whatever it is.
      if (end === 1 && i === 0 && !/^\p{Lu}{3,}$/u.test(all[0])) end = 0;
      if (end > i) {
        names.add(all.slice(i, end).map(stem).join(" "));
        i = end - 1;
      } else words.add(stem(all[i]));
    }
  }
}

function vietnamese(title: string, names: Set<string>, words: Set<string>, places: Set<string>) {
  // Each part between marks on its own: two words with a comma between them are no pair.
  for (const part of title.normalize("NFC").split(/[,.:;!?"“”'‘’()|–—]+|\s-\s/u)) {
    const all = tokens(part);
    const plain: string[][] = [[]];
    for (let i = 0; i < all.length; ) {
      // A run of words with capitals is one name: "Nguyễn Thị Phương Thảo", "Stanley Brothers".
      let end = i;
      while (end < all.length && capital(all[end])) end++;
      const run = all.slice(i, end);
      const name = run.map((w) => w.toLowerCase()).join(" ");
      const one = run.length === 1 && (/^\p{Lu}[\p{Lu}\d]{2,}$/u.test(run[0]) || (name.length > 2 && !SYLLABLE.test(name)));
      // "Khởi tố" at the start of a sentence is no name, "Hà Nội" there is.
      // "Phó Chủ tịch", "Ban Quản lý": an office with capitals names nobody.
      const office = run.length > 0 && titlesVi.has(run[0].toLowerCase());
      if (!office && (run.length > 1 || one || placesVi.has(name))) {
        if (placesVi.has(name)) places.add(name);
        else if (!everydayVi.has(name)) names.add(name);
        plain.push([]);
        i = end;
      } else {
        if (/^\d/.test(all[i])) plain.push([]);
        else plain[plain.length - 1].push(all[i].toLowerCase());
        i++;
      }
    }
    for (const run of plain) for (let i = 0; i + 1 < run.length; i++) if (!everydayVi.has(`${run[i]} ${run[i + 1]}`) && !smallVi.has(run[i]) && !smallVi.has(run[i + 1])) words.add(`${run[i]} ${run[i + 1]}`);
  }
}

/** The names and the places in one headline. */
export function namedIn(title: string, lang: ThreadLang = detectLang(title)): { n: Set<string>; p: Set<string> } {
  const n = new Set<string>(), p = new Set<string>();
  (lang === "vi" ? vietnamese : english)(plainTitle(title), n, new Set(), p);
  return { n, p };
}

/** Reports that come back whatever happened. */
export const isRoutine = (title: string) => ROUTINE.some((r) => r.test(title.normalize("NFC")));

/** What these headlines of one story (the newest first) are recognized by. Null: a routine report, or nothing rare in it. */
export function signOf(titles: string[], lang: ThreadLang = detectLang(titles[0] ?? "")): Sign | null {
  const own = titles.filter((t) => detectLang(t) === lang).slice(0, MOST_TITLES);
  if (!own.length || own.some(isRoutine)) return null;
  const n = new Set<string>(), w = new Set<string>(), p = new Set<string>();
  own.forEach((t, i) => {
    const n1 = new Set<string>(), w1 = new Set<string>(), p1 = new Set<string>();
    (lang === "vi" ? vietnamese : english)(plainTitle(t), n1, w1, p1);
    // Two events of one kind can stand in one story ("Khởi công Khu đô thị Măng Đen", "... Tiền Châu"). The step shows the first
    // headline, so one that names only others says nothing about it.
    const said = t.toLowerCase();
    if (i && n.size && n1.size && ![...n1].some((x) => n.has(x)) && ![...n].some((x) => x.split(" ").some((y) => y.length > 2 && said.includes(y)))) return;
    for (const [from, to] of [[n1, n], [w1, w], [p1, p]] as const) for (const x of from) to.add(x);
  });
  // A word one outlet writes in capitals everywhere and another as a name is a name.
  for (const x of n) for (const y of [x, ...(lang === "en" ? x.split(" ") : [])]) w.delete(y);
  return n.size + w.size > 1 ? { lang, n: [...n].slice(0, MOST_NAMES), w: [...w].slice(0, MOST_WORDS), ...(p.size ? { p: [...p].slice(0, 4) } : {}) } : null;
}
export const signOfNews = (items: Pick<NewsItem, "title" | "titleOrig">[]) => signOf(items.map((i) => i.titleOrig ?? i.title));

/** Vietnamese pairs overlap ("công bố", "bố thông", "thông tin" is three pairs of four syllables): two syllables are one word. */
const count = (lang: ThreadLang, words: string[]) => (lang === "vi" ? Math.floor(new Set(words.flatMap((w) => w.split(" "))).size / 2) : words.length);
const weigh = (lang: ThreadLang, names: number, words: string[]) => {
  const rare = words.filter((w) => !kinds.has(w));
  return { rare: count(lang, rare), beside: count(lang, rare) + Math.min(names ? MOST_KINDS : 9, words.length - rare.length) * KIND };
};

export interface Shared {
  names: string[];
  words: string[];
  weight: number;
  /** Part of the shorter headline's weight, and of the longer one's. */
  share: number;
  shareOfLonger: number;
}
export function sharedOf(a: Sign, b: Sign): Shared & { rare: number; beside: number } {
  const parts = (s: Sign) => new Set([...s.n, ...s.w, ...(s.lang === "en" ? s.n.flatMap((x) => x.split(" ")) : [])]);
  const inA = parts(a), inB = parts(b);
  // A name counts when the other headline has all of its words, with or without capitals.
  const has = (set: Set<string>, x: string) => set.has(x) || (a.lang === "en" && x.includes(" ") && x.split(" ").every((p) => set.has(p)));
  const names = [...new Set([...a.n.filter((x) => has(inB, x)), ...b.n.filter((x) => has(inA, x))])].filter((x, _, all) => !all.some((y) => y !== x && ` ${y} `.includes(` ${x} `)));
  const inNames = new Set(names.flatMap((x) => [x, ...x.split(" ")]));
  const words = a.w.filter((x) => inB.has(x) && !inNames.has(x));
  const got = weigh(a.lang, names.length, words);
  const weight = names.length * NAME + got.beside;
  const full = (s: Sign) => s.n.length * NAME + weigh(s.lang, 0, s.w).beside;
  // "Musk" and "SpaceX" go together in the news whatever happened: a word that is part of a name in either headline is no second thing.
  const someName = new Set([...a.n, ...b.n].flatMap((x) => x.split(" ")));
  const own = weigh(a.lang, names.length, words.filter((x) => !someName.has(x)));
  return { names, words, weight, rare: own.rare, beside: own.beside, share: weight / Math.max(1, Math.min(full(a), full(b))), shareOfLonger: weight / Math.max(1, full(a), full(b)) };
}

/** Do these two stories tell of the same event? */
export function sameEvent(a: Sign, b: Sign): boolean {
  if (a.lang !== b.lang) return false;
  const { names, weight, rare, beside, share, shareOfLonger } = sharedOf(a, b);
  const differ = (x: string[] = [], y: string[] = []) => x.length > 0 && y.length > 0 && !x.some((v) => y.includes(v));
  // "Missouri sues TikTok", "Michigan sues TikTok": two events, unless nearly every word is the same.
  if (differ(a.p, b.p) && share < 0.8) return false;
  if (names.length) return weight >= ENOUGH && beside >= 1 && share >= MIN_SHARE;
  if (differ(a.n, b.n) && share < 0.8) return false;
  // One headline names the province and the other does not: the same phrase is said of another one every week.
  if (a.lang === "vi" && (shareOfLonger < MIN_SHARE_NO_NAME_VI || !!a.p?.length !== !!b.p?.length)) return false;
  return rare >= 3 ? weight >= ENOUGH_NO_NAME && share >= MIN_SHARE : rare >= 2 && !a.n.length && !b.n.length && weight >= 3 && share >= 0.8;
}

/**
 * Which of these threads (each: the signs of its steps, oldest first) the story continues, or -1. It must match one of the last
 * LOOK_BACK steps and still share something rare with the first one, so a thread cannot wander off step by step. The best match
 * wins; two equally good ones are a doubt, and a doubt is no link.
 */
export const LOOK_BACK = 4;
export function threadFor(sign: Sign, threads: Sign[][]): number {
  let best = -1, score = 0, tie = false;
  threads.forEach((steps, i) => {
    if (!steps.length || !steps.slice(-LOOK_BACK).some((s) => sameEvent(sign, s))) return;
    const first = sharedOf(sign, steps[0]);
    if (first.weight < 1) return;
    const top = Math.max(...steps.slice(-LOOK_BACK).map((s) => sharedOf(sign, s)).map((x) => x.weight + x.share));
    if (top > score) (best = i), (score = top), (tie = false);
    else if (top === score) tie = true;
  });
  return tie ? -1 : best;
}
