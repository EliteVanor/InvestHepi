/**
 * V_45: "Explain it to..." a friend, my parents or a class. Every version is put together by code from what the page already
 * has: the card (or, without AI, the headlines), the prices, the glossary and our own general sentences (words.ts). No AI and
 * no new claim about the story. Nothing about the person who sends it is in a text or a link. Pure.
 */
import { symName } from "@/components/labels";
import type { T } from "../i18n/core";
import { isLang, langInfo, type LangCode } from "../languages";
import { fillIn } from "../one-stop";
import type { StoryCard } from "../stories/types";
import { clip } from "../stories/view";
import { finderIn, termsIn } from "../terms/all";
import { termForSlug, type TermId } from "../terms/ids";
import { markTerms } from "../terms/match";
import { conceptSlug } from "../stories/view";
import { dayWords } from "../vn-day-lines";
import { TOPICS, tellWords, type Topic } from "./words";

export const TELL_TO = ["friend", "parents", "class"] as const;
export type TellTo = (typeof TELL_TO)[number];
export const isTellTo = (s: unknown): s is TellTo => TELL_TO.some((x) => x === s);

/** A story as the versions need it: an explained card, or only headlines (`what` empty). */
export interface TellStory {
  id: string;
  title: string;
  /** The language the story's own text is in. */
  lang: string;
  what: string;
  why: string;
  outlets: string[];
  at: string;
  /** `pct`: the move on the day, when we have it. */
  markets: { symbol: string; pct?: number; direction?: "up" | "down" | "flat"; text?: string }[];
  concepts: string[];
  /** The outlets' own headlines, for a story without an explanation. */
  heads: { source: string; title: string }[];
  /** SJC gold for a Vietnamese reader of a gold story: a sentence with its day and source. */
  gold?: string;
}

const TOPIC_TERMS: Partial<Record<TermId, Topic>> = {
  "interest-rate": "rates", "central-bank": "rates", "federal-reserve": "rates", "basis-point": "rates", "bond-yield": "rates", "yield-curve": "rates", "quantitative-easing": "rates", bond: "rates",
  inflation: "inflation", cpi: "inflation", tariff: "inflation",
  "exchange-rate": "currency", "dollar-index": "currency",
  "jobs-report": "jobs", recession: "jobs",
  stock: "stocks", index: "stocks", "bull-market": "stocks", "bear-market": "stocks", correction: "stocks", rally: "stocks", earnings: "stocks", dividend: "stocks", ipo: "stocks", "market-cap": "stocks", "vn-index": "stocks", "foreign-net-selling": "stocks", buyback: "stocks",
};
/** Gold, oil and crypto are no glossary words of their own. Narrow on purpose: "golden", "vàng" the colour and the French "or" are something else.
 * `\b` knows only plain Latin letters (it never stands before "Öl"), so words with other letters use `\p{L}`. */
const WORDS_OF: [Topic, RegExp][] = [
  ["gold", /\bgold(?!en|man|s?mith| medal| card)\b|(?:giá|mua|bán|tiệm|miếng|trang sức|thị trường) vàng|vàng (?:miếng|nhẫn|SJC|thế giới|trang sức)|黄金|黃金|金价|金価格|金相場|금값|금 가격|\boro\b(?! olímpico)|(?:cours|prix|once) (?:de l['’]|d['’])or\b|\bGoldpreis/iu],
  ["oil", /\b(?:crude|oil|opec\+?|petrol|gasoline)\b(?! paint)|giá (?:dầu|xăng)|dầu thô|xăng dầu|原油|石油|油价|油價|ガソリン|유가|원유|휘발유|(?<!\p{L})(?:petróleo|crudo|gasolina|pétrole|essence|Erdöl|Rohöl|Öl|Ölpreis\w*|Benzin)(?![\p{L}])/iu],
  ["crypto", /\b(?:bitcoin|crypto\w*|ethereum|stablecoins?|criptomonedas?|cryptomonnaies?|krypto\w*)|tiền (?:số|mã hóa|điện tử|ảo)|比特币|加密货币|虚拟货币|ビットコイン|暗号資産|仮想通貨|비트코인|가상자산|암호화폐/iu],
];
const SYMBOL_TOPIC: Record<string, Topic> = { "GC=F": "gold", GLD: "gold", "CL=F": "oil", "BZ=F": "oil", USO: "oil", "DX-Y.NYB": "currency", "^TNX": "rates" };
const topicOf = (symbol: string): Topic => SYMBOL_TOPIC[symbol] ?? (/=X$/.test(symbol) ? "currency" : /-USD$/.test(symbol) ? "crypto" : "stocks");

export const HOME_LINES = 2;
/** What a story can touch at home: what its title names first, then the rest of the text, its markets and its terms. */
export function topicsOf(s: TellStory): Topic[] {
  const inText = (text: string): Topic[] => {
    const ids = new Set<TermId>();
    markTerms(text, finderIn(s.lang), ids, 12);
    const hits = new Set<Topic>([...WORDS_OF.filter(([, re]) => re.test(text)).map(([t]) => t), ...[...ids].flatMap((id) => TOPIC_TERMS[id] ?? [])]);
    return TOPICS.filter((t) => hits.has(t));
  };
  const named = inText([s.title, ...s.heads.map((h) => h.title)].join("\n"));
  const rest = new Set<Topic>([...inText(`${s.what}\n${s.why}`), ...s.markets.map((m) => topicOf(m.symbol)), ...s.concepts.flatMap((c) => TOPIC_TERMS[termForSlug(conceptSlug(c)) as TermId] ?? [])]);
  const all = [...new Set([...named, ...TOPICS.filter((t) => rest.has(t))])];
  // Nearly every story moves some index: that line is for a story about nothing else, or one whose title is about shares.
  return (all.length > 1 && !named.includes("stocks") ? all.filter((t) => t !== "stocks") : all).slice(0, HOME_LINES);
}

/** The first sentences of a text, at least `least` characters of them (one short sentence alone says little). */
export function firstSentences(text: string, lang: string, least = 60): string {
  let out = "";
  for (const { segment } of new Intl.Segmenter(lang, { granularity: "sentence" }).segment(text.trim())) {
    if (out && out.trim().length >= least) break;
    out += segment;
  }
  return out.trim();
}

export interface TellWord {
  name: string;
  plain: string;
  lang: string;
}
export interface Told {
  title: string;
  /** The language of the story's own text (the rest is in the reader's). */
  written: string;
  explained: boolean;
  what: string[];
  home: string[];
  numbers: string[];
  words: TellWord[];
  questions: { q: string; a: string }[];
  by: string;
  date: string;
}

const MOST_WORDS = 4;
/** The word to explain for a topic, when the story's text names no glossary word. */
const WORD_OF: Record<Topic, TermId> = { gold: "safe-haven", rates: "interest-rate", inflation: "inflation", oil: "commodity", currency: "exchange-rate", crypto: "volatility", jobs: "jobs-report", stocks: "index" };
const FLAT_PCT = 0.1;
/** A yield rises when its bond gets cheaper, and the VIX is a measure of nerves: "would the price rise?" has no right answer for them, and
 * "the yield rose 2%" reads as two points. */
const NO_PRICE = new Set(["^TNX", "^FVX", "^TYX", "^IRX", "^VIX"]);

export function tell(s: TellStory, t: T, lang: LangCode, now = new Date()): Told {
  const w = tellWords(lang);
  const f = dayWords(t, lang);
  const explained = !!s.what.trim();
  const list = (l: string[]) => new Intl.ListFormat(langInfo(lang).locale, { type: "conjunction" }).format(l);
  const topics = topicsOf(s);
  const seen = new Set<TermId>();
  markTerms([s.title, s.what, s.why, ...s.heads.map((h) => h.title)].join("\n"), finderIn(s.lang), seen, MOST_WORDS);
  for (const c of s.concepts) {
    const id = termForSlug(conceptSlug(c));
    if (id && seen.size < MOST_WORDS) seen.add(id);
  }
  for (const x of topics) if (seen.size < 2) seen.add(WORD_OF[x]);
  const file = termsIn(lang).terms;
  const words = [...seen].map((id) => ({ name: file[id].name, plain: file[id].plain, lang }));

  const outlets = s.outlets.slice(0, 4);
  const questions: Told["questions"] = [];
  const move = s.markets.find((m) => m.text?.trim() && m.direction && !NO_PRICE.has(m.symbol));
  const word = words[0] && { q: fillIn(w.qWord, { w: words[0].name }), a: words[0].plain };
  if (explained) {
    if (s.why.trim()) questions.push({ q: w.qWhy, a: s.why });
    if (move) questions.push({ q: fillIn(w.qMove, { n: symName(t, move.symbol) }), a: `${move.direction === "up" ? w.aUp : move.direction === "down" ? w.aDown : w.aFlat} ${move.text}` });
  } else {
    if (s.heads.length > 1) questions.push({ q: fillIn(w.qTwo, { a: s.heads[0].source, b: s.heads[1].source }), a: w.aTwo });
  }
  if (word && questions.length < 2) questions.push(word);
  if (questions.length < 2) questions.push({ q: w.qFacts, a: w.aFacts });
  if (questions.length < 2) questions.push({ q: w.qWhere, a: w.aWhere });

  return {
    title: s.title,
    written: isLang(s.lang) ? s.lang : "en",
    explained,
    what: explained ? [s.what] : [],
    home: topics.length ? topics.map((x) => w.topics[x]) : [explained ? w.none : w.noneHead],
    numbers: [
      ...s.markets.filter((m) => Number.isFinite(m.pct) && !NO_PRICE.has(m.symbol)).slice(0, 2).map((m) => fillIn(Math.abs(m.pct!) < FLAT_PCT ? w.flat : m.pct! > 0 ? w.rose : w.fell, { n: symName(t, m.symbol), p: f.pct(m.pct!, 1) })),
      ...(s.gold && topics.includes("gold") ? [s.gold] : []),
    ],
    words,
    questions: questions.slice(0, 2),
    by: outlets.length ? fillIn(w.by, { o: list(outlets) }) : "",
    date: new Intl.DateTimeFormat(langInfo(lang).locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.parse(s.at) || now.getTime())),
  };
}

/** A version as plain lines for a chat (Zalo, Messenger, KakaoTalk, LINE and WhatsApp show no formatting). The address follows on its own line. */
export function tellText(d: Told, to: TellTo, t: T, lang: LangCode): string {
  const w = tellWords(lang);
  const by = [d.by, d.date].filter(Boolean).join(" ");
  if (to === "friend") {
    // Three lines: the title, what happened, what it can mean.
    const lead = d.explained ? firstSentences(d.what[0], d.written) : (d.numbers[0] ?? w.only);
    return [d.title, clip(lead, 240), d.home[0], "", by].join("\n");
  }
  const part = (label: string, lines: string[]) => (lines.length ? ["", `${label}:`, ...lines] : []);
  if (to === "parents")
    return [d.title, ...part(w.happened, d.explained ? d.what : [w.only]), ...part(w.home, d.home), ...part(w.numbers, d.numbers), "", by, w.info, w.scam].join("\n");
  return [
    d.title,
    ...part(w.happened, d.explained ? d.what : [w.only]),
    ...part(w.questions, d.questions.map((x, i) => `${i + 1}. ${x.q}`)),
    ...part(w.words, d.words.map((x) => `• ${x.name}: ${x.plain}`)),
    ...part(w.answers, d.questions.map((x, i) => `${i + 1}. ${x.a}`)),
    "",
    by,
    ...(d.explained ? [t("story.trust")] : []),
  ].join("\n");
}
