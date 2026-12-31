/**
 * explainStories (v19b design section 4): the one AI call that turns up to 10 stories into cards. No
 * rule-based fallback: when every model fails it throws and the caller keeps the previous cards.
 * Fitting (audit row 22): Gemini and Claude get every story with full snippets; a Groq step drops the
 * lowest-ranked stories whole until input + output fits. Guards after the reply: sources must be the
 * story's own headlines, a past event must be one offered, market % come from the snapshot, and a
 * sentence holding a number the input doesn't have is removed, with what follows it.
 */
import { z } from "zod";
import { generateJSON, type Route } from "../llm";
import { estimateTokens } from "../llm/openai-compat";
import { alignMovers, headlineMentions } from "../movers";
import { isMarketWide } from "../symbols";
import type { Analysis, CalendarEvent, Direction, NewsItem, Quote, SectionId } from "../types";
import type { Story } from "./cluster";
import { type Cites, MOST_CITES, readMarks, sentencesOf, withoutMarks } from "./cite";
import { EXPLAIN_HINT, buildExplainSystem, buildExplainUser, contextText } from "./explain-prompt";
import { candidates, type PastEvent } from "./past";
import type { Made, StoryCard, StoryScope } from "./types";
import { FIX_TEXT_MAX } from "./fix-size";
import { clip, conceptTerm } from "./view";
import { strayWeekdays } from "./weekday";

export interface ExplainInput {
  scope: StoryScope;
  section: SectionId;
  stories: Story[];
  /** Titles of this run's stories whose cards are still fresh: not explained again, but the big picture may name them. */
  covered: string[];
  /** Per story id: what its current card says ("what happened"), so a card written again leads with what is new. Not a source: the number guard ignores it. */
  told?: Record<string, string>;
  /** Candidates mode (owner Q16): the model writes cards only for this many of each kind, the most important. Unset: every story. */
  want?: { important: number; interesting: number };
  market: { quotes: Quote[]; macro?: Quote[]; sectors?: Quote[] };
  calendar: CalendarEvent[];
  lang: "en" | "vi";
  now: Date;
}
export interface ExplainResult {
  cards: StoryCard[];
  /** V_48: per story id, the model's sentence that what readers were last told was wrong. */
  corrections: Record<string, string>;
  bigPicture: string[];
  /** `sourceIds` index the members of the explained stories, flattened in story order. */
  movers: Analysis["movers"];
  watch: string[];
  provider: string;
  note?: string;
  /** Stories that didn't fit a provider's request-size limit (lowest ranked first to go). */
  leftOut: string[];
  made: Made;
}

/** ~2.1K tokens out for 10 stories (design budget), with room. */
export const EXPLAIN_MAX_TOKENS = 2500;
/** Vietnamese takes about twice the tokens per character: the Vietnam run's reply was cut off at 2,500 (Dec 1 2026). */
export const explainMaxTokens = (lang: "en" | "vi") => (lang === "vi" ? 4500 : EXPLAIN_MAX_TOKENS);

// Kept free of min/max constraints so it works as a Claude structured-output schema too.
const Dir = z.enum(["up", "down", "flat"]);
export const ExplainSchema = z.object({
  big_picture: z.array(z.string()),
  stories: z.array(
    z.object({
      story: z.string(),
      title: z.string(),
      what: z.string(),
      why: z.string(),
      markets: z.array(z.object({ ticker: z.string(), direction: Dir, text: z.string() })),
      world: z.string(),
      past_id: z.string().nullable(),
      different: z.string(),
      watch: z.string().optional(),
      concepts: z.array(z.string()),
      source_ids: z.array(z.string()),
      importance: z.number(),
      correction: z.string().optional(),
    }),
  ),
  movers: z.array(z.object({ ticker: z.string(), why: z.string(), source_ids: z.array(z.string()) })),
  watch: z.array(z.string()),
});
export type RawExplain = z.infer<typeof ExplainSchema>;

const str = (v: unknown) => (v == null ? "" : String(v));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown) => arr(v).map(str).filter((s) => s.trim());

/** Repair common free-model slips (story as a number, "null" strings, numeric ids, missing arrays). */
export function normalizeExplain(input: unknown): unknown {
  const o = (input ?? {}) as Record<string, unknown>;
  const dir = (d: unknown) => {
    const s = str(d).toLowerCase();
    return s.startsWith("up") ? "up" : s.startsWith("down") ? "down" : "flat";
  };
  return {
    big_picture: strs(o.big_picture),
    stories: arr(o.stories).map((x) => {
      const s = (x ?? {}) as Record<string, unknown>;
      const n = str(s.story).trim();
      const past = str(s.past_id).trim();
      return {
        story: /^\d+$/.test(n) ? `S${n}` : n.toUpperCase(),
        title: str(s.title),
        what: str(s.what),
        why: str(s.why),
        markets: arr(s.markets).map((m) => {
          const q = (m ?? {}) as Record<string, unknown>;
          return { ticker: str(q.ticker), direction: dir(q.direction), text: str(q.text) };
        }),
        world: str(s.world),
        past_id: !past || /^(null|none|n\/a)$/i.test(past) ? null : past,
        different: str(s.different),
        ...(s.watch != null && str(s.watch).trim() ? { watch: str(s.watch) } : {}),
        ...(s.correction != null && !/^(null|none|n\/a|)$/i.test(str(s.correction).trim()) ? { correction: str(s.correction) } : {}),
        concepts: strs(s.concepts),
        source_ids: strs(s.source_ids),
        importance: s.importance == null || s.importance === "" || !Number.isFinite(Number(s.importance)) ? 3 : Math.min(5, Math.max(1, Math.round(Number(s.importance)))),
      };
    }),
    movers: arr(o.movers).map((x) => {
      const m = (x ?? {}) as Record<string, unknown>;
      return { ticker: str(m.ticker), why: str(m.why), source_ids: strs(m.source_ids) };
    }),
    watch: strs(o.watch),
  };
}

export function parseExplain(raw: unknown): RawExplain {
  const p = ExplainSchema.safeParse(normalizeExplain(raw));
  if (!p.success) throw new Error(`explain JSON doesn't match the schema: ${p.error.issues[0]?.message}`);
  if (!p.data.stories.length && !p.data.big_picture.length) throw new Error("model reply had no usable content (no stories, no big picture)");
  return p.data;
}

// --- guards (pure, exported for tests) ---

/** a. Cited ids that are members of this story, de-duplicated. */
export function memberSources(ids: string[], story: Story): string[] {
  const own = new Set(story.members.map((m) => m.id));
  return [...new Set(ids.filter((id) => own.has(id)))];
}

/** b. The past-event id only if it was one of this story's candidates. */
export function pastFor(id: string | null | undefined, cands: PastEvent[]): string | null {
  const clean = str(id).trim().replace(/^P:/i, "");
  return cands.some((c) => c.id === clean) ? clean : null;
}

/**
 * c. Snapshot tickers only, with the snapshot's % (never the model's). With the story: a company's shares only
 * when one of its reports names the company (Nov 26: Apple's iPhone story was tied to FPT "though not directly
 * related", a Taiwan tariff story to TSMC); a whole market (index, oil, a currency, a fund) stays the prompt's call.
 */
export function alignMarkets(markets: { ticker: string; direction: Direction; text: string }[], quotes: Quote[], story?: Story): StoryCard["markets"] {
  const by = new Map(quotes.map((q) => [q.symbol.toUpperCase(), q]));
  const named = (symbol: string) => !story || isMarketWide(symbol) || story.members.some((m) => headlineMentions(`${m.title} ${m.summary ?? ""}`, symbol));
  return markets.flatMap((m) => {
    const q = by.get(m.ticker.trim().toUpperCase());
    return q && named(q.symbol) ? [{ symbol: q.symbol, direction: m.direction, changePct: q.changePct, text: m.text }] : [];
  });
}

const NUM = /\d+(?:[.,]\d+)*/g;
/** A number token's readings as [value, decimals]: "1.700"/"1,700" → 1700 (or 1.7), "4,3" → 4.3, "1,234.5" → 1234.5. */
function readings(tok: string): [number, number][] {
  const seps = tok.match(/[.,]/g) ?? [];
  if (!seps.length) return [[Number(tok), 0]];
  const parts = tok.split(/[.,]/);
  const out: [number, number][] = [];
  if (new Set(seps).size === 2) {
    const last = tok.search(/[.,][^.,]*$/);
    const dec = tok.slice(last + 1);
    out.push([Number(tok.slice(0, last).replace(/[.,]/g, "") + "." + dec), dec.length]);
    return out;
  }
  if (parts.slice(1).every((p) => p.length === 3)) out.push([Number(parts.join("")), 0]);
  if (seps.length === 1) out.push([Number(parts.join(".")), parts[1].length]);
  return out;
}
const ignored = (tok: string) => /^\d$/.test(tok) || (/^\d{4}$/.test(tok) && +tok >= 1990 && +tok <= 2035);

/**
 * d. Numbers in `text` that don't appear in `haystack` (allowing either decimal mark and rounding of an
 * input figure). One-digit numbers and years 1990-2035 are ignored.
 */
export function untraceableNumbers(text: string, haystack: string): string[] {
  const known = (haystack.match(NUM) ?? []).flatMap(readings);
  return (text.match(NUM) ?? []).filter((tok) => !ignored(tok) && !readings(tok).some(([v, d]) => known.some(([h]) => Number(h.toFixed(d)) === v)));
}

/**
 * d. The sentences before the first one with an untraceable number. What comes after it goes too (V_53): it leans on the sentence that is
 * gone. On Dec 26 2026 a card began with "At the same time, the central rate was also lowered", and nothing said what the same time was.
 */
function upToFirstCut<T>(sentences: T[], textOf: (s: T) => string, haystack: string, stray: (text: string) => string[] = () => []): T[] {
  const cut = sentences.findIndex((s) => untraceableNumbers(textOf(s), haystack).length || stray(textOf(s)).length);
  return cut < 0 ? sentences : sentences.slice(0, cut);
}
export const dropUntraceable = (text: string, haystack: string): string =>
  upToFirstCut(sentencesOf(text).map((s) => s.trim()).filter(Boolean), (s) => s, haystack).join(" ");

/** What a card says when nothing is left of why it matters: the prompt asks the model for the same words. Translated like the rest. */
const WHY_UNCLEAR = { en: "Not clear from the reports.", vi: "Các bài báo chưa nói rõ." };

const figures = (text: string) => (text.match(NUM) ?? []).filter((tok) => !ignored(tok));
/**
 * e. V_48: a text of the card and where each of its sentences comes from. Marks leave the text; an id that is not a report of this story is
 * dropped; a figure points to a report that has it, also when the model named another report or none (a figure from the price data has none).
 */
export function citedText(text: string, haystack: string, story: Story, known: Set<string>, stray?: (text: string) => string[]): { text: string; ids: string[][] } {
  const kept = upToFirstCut(readMarks(text, known), (s) => s.text, haystack, stray);
  const has = (m: NewsItem, tok: string) => !untraceableNumbers(tok, `${m.title} ${m.summary ?? ""}`).length;
  return {
    text: kept.map((s) => s.text).join(" "),
    ids: kept.map((s) => {
      let ids = memberSources(s.ids, story);
      for (const tok of figures(s.text)) {
        const from = story.members.filter((m) => has(m, tok)).map((m) => m.id);
        if (!from.length || from.some((id) => ids.includes(id))) continue;
        ids = [from[0], ...ids];
      }
      return ids.slice(0, MOST_CITES);
    }),
  };
}

/** The card's short list of reports, numbered in the order they are met, and which sentence has which. Nothing when no sentence has one. */
export function citesOf(what: string[][], why: string[][], story: Story): Cites | undefined {
  const refs: Cites["refs"] = [];
  const by = new Map(story.members.map((m) => [m.id, m]));
  const number = (id: string) => {
    const i = refs.findIndex((r) => r.id === id);
    const m = by.get(id)!;
    return i >= 0 ? i : refs.push({ id, source: m.source, link: m.link }) - 1;
  };
  const numbers = (l: string[][]) => l.map((ids) => ids.map(number).sort((a, b) => a - b));
  const cites = { what: numbers(what), why: numbers(why) };
  return refs.length ? { refs, ...cites } : undefined;
}

// --- the call ---

/** Stories that fit `limit` tokens: input order is rank, so the lowest ranked drop first, always whole. */
export function fitStories(stories: Story[], size: (kept: Story[]) => number, limit: number): number {
  for (let k = stories.length; k > 1; k--) if (size(stories.slice(0, k)) <= limit) return k;
  return Math.min(1, stories.length);
}

const memberText = (s: Story) => s.members.map((m) => `${m.title} ${m.summary ?? ""}`).join("\n");

export async function explainStories(input: ExplainInput, route: Route): Promise<ExplainResult> {
  const cands = input.stories.map((s) => candidates(s, input.section));
  const system = buildExplainSystem(input);
  const context = contextText(input);
  const prompt = (k: number) => ({ system, user: buildExplainUser(input, input.stories.slice(0, k), cands, context) });
  // The prompt of the step being tried; the successful step's is the last one built.
  let shown = input.stories.length;
  const { value: raw, provider, note } = await generateJSON(route, {
    build: () => prompt((shown = input.stories.length)),
    fit: (limit) => {
      shown = fitStories(input.stories, (kept) => estimateTokens(system + EXPLAIN_HINT + prompt(kept.length).user), limit);
      return prompt(shown);
    },
    hint: EXPLAIN_HINT,
    parse: parseExplain,
    maxTokens: explainMaxTokens(input.lang),
  });

  const stories = input.stories.slice(0, shown);
  const explainedAt = input.now.toISOString();
  const cards: StoryCard[] = [];
  const corrections: Record<string, string> = {};
  const done = new Set<number>();
  const made: Made = { offered: shown, written: raw.stories.length, noSource: 0, cut: 0, numbers: [] };
  const known = new Set(input.stories.flatMap((s) => s.members.map((m) => m.id)));
  for (const c of raw.stories) {
    const i = Number(c.story.replace(/^S/i, "")) - 1;
    const s = stories[i];
    if (!s || done.has(i)) continue;
    if (!memberSources(c.source_ids, s).length) {
      made.noSource++;
      continue;
    }
    done.add(i);
    const hay = `${memberText(s)}\n${context}`;
    const clean = (t: string) => dropUntraceable(withoutMarks(t, known), hay);
    const past = pastFor(c.past_id, cands[i]);
    const watch = c.watch ? clean(c.watch) : "";
    // Only what happened: "watch" and "why" may name a day of the calendar.
    const stray = (t: string) => strayWeekdays(t, s.members.map((m) => ({ text: `${m.title} ${m.summary ?? ""}`, at: m.undated ? undefined : m.publishedAt })), input.now);
    const what = citedText(c.what, hay, s, known, stray);
    const why = citedText(c.why, hay, s, known);
    const cites = citesOf(what.ids, why.ids, s);
    // "What happened" failed the guard (a figure or a weekday from nowhere) at its first sentence: no card beats one that starts in the middle.
    if (!what.text) {
      made.cut++;
      const first = readMarks(c.what, known)[0]?.text ?? "";
      made.numbers.push(...untraceableNumbers(first, hay), ...stray(first));
      continue;
    }
    // Only about a card that readers had, and its figures may also be the old card's: it says what was wrong.
    const told = input.told?.[s.id];
    const wrong = told && c.correction ? clip(dropUntraceable(withoutMarks(c.correction, known), `${hay}\n${told}`), FIX_TEXT_MAX) : "";
    if (wrong) corrections[s.id] = wrong;
    cards.push({
      id: s.id,
      scope: input.scope,
      kind: s.kind,
      lang: input.lang,
      explainedAt,
      outletsAtExplain: s.outlets.length,
      title: clean(c.title) || s.members[0].title,
      outlets: s.outlets,
      what: what.text,
      why: why.text || WHY_UNCLEAR[input.lang],
      ...(cites ? { cites } : {}),
      markets: alignMarkets(c.markets, input.market.quotes, s).map((m) => ({ ...m, text: clean(m.text) })),
      world: clean(c.world),
      past: past ? { id: past, different: clean(c.different) } : null,
      ...(watch ? { watch } : {}),
      concepts: [...new Set(c.concepts.map(conceptTerm).filter(Boolean))].slice(0, 3),
      importance: c.importance,
      memberIds: s.members.map((m) => m.id),
    });
  }

  // Movers and top-level lines may draw on any shown story.
  const news: NewsItem[] = stories.flatMap((s) => s.members);
  const allHay = `${stories.map(memberText).join("\n")}\n${context}`;
  const index = new Map(news.map((m, i) => [m.id, i]));
  const movers = alignMovers(
    raw.movers.map((m) => ({ ticker: m.ticker, changePct: 0, why: dropUntraceable(withoutMarks(m.why, known), allHay), sourceIds: m.source_ids.flatMap((id) => (index.has(id) ? [index.get(id)!] : [])) })),
    input.market.quotes,
    news,
  );
  const lines = (xs: string[]) => xs.map((t) => dropUntraceable(withoutMarks(t, known), allHay)).filter(Boolean);
  return {
    cards,
    made: { ...made, numbers: made.numbers.slice(0, 20) },
    corrections,
    bigPicture: lines(raw.big_picture).slice(0, 3),
    movers,
    watch: lines(raw.watch),
    provider,
    note,
    leftOut: input.stories.slice(shown).map((s) => s.id),
  };
}
