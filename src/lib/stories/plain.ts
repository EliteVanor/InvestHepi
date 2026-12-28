/**
 * V_33: today's stories without AI, for the rule-based briefing (the store refuses, or every model failed).
 * The same clustering and ranking as the explained cards (cluster.ts, pick.ts); each story carries only what
 * the outlets published: their headlines and links, plus the markets a headline names. Nothing is explained,
 * and the page says so. Pure, no I/O.
 */
import { headlineMentions } from "../movers";
import { isMarketWide } from "../symbols";
import type { Quote } from "../types";
import { relatedStories, type Story } from "./cluster";
import { SHARED_PICK, shownStories, storyCompanies, type PickOpts } from "./pick";
import { withDiffer } from "./differ";
import type { PlainStory, StoryCard } from "./types";

export const PLAIN_IMPORTANT = 8;
export const PLAIN_INTERESTING = 2;
/** Outlets linked per story, and markets shown per story. */
export const PLAIN_LINKS = 4;
const PLAIN_MARKETS = 2;

/** "The dollar" and "volatility" are everyday words (a billion-dollar deal), so a headline never names these markets. */
const TOO_COMMON = new Set(["DX-Y.NYB", "^VIX"]);

/** One link per outlet, newest first. */
function links(s: Story): PlainStory["links"] {
  const seen = new Set<string>();
  return s.members.filter((m) => !seen.has(m.source) && (seen.add(m.source), true)).slice(0, PLAIN_LINKS).map((m) => ({ source: m.source, title: m.title, link: m.link, at: m.publishedAt }));
}

/** The markets the story's headlines name: companies first, then the largest move. Science and culture stories name none. */
function marketsOf(s: Story, quotes: Quote[]): string[] {
  if (s.kind === "interesting") return [];
  const companies = new Set(storyCompanies(s, quotes));
  const wide = quotes.filter((q) => isMarketWide(q.symbol) && !TOO_COMMON.has(q.symbol) && s.members.some((m) => headlineMentions(m.title, q.symbol)));
  const move = (q: Quote) => (Number.isFinite(q.changePct) ? Math.abs(q.changePct) : 0);
  const all = [...quotes.filter((q) => companies.has(q.symbol)), ...wide];
  return [...new Set(all.sort((a, b) => Number(companies.has(b.symbol)) - Number(companies.has(a.symbol)) || move(b) - move(a)).map((q) => q.symbol))].slice(0, PLAIN_MARKETS);
}

/** `quotes`: the section's snapshot (ranking); `macro`: more markets a headline may name (oil, gold). */
export function plainStories(stories: Story[], quotes: Quote[], macro: Quote[] = [], interests = false): PlainStory[] {
  const opts: PickOpts = interests ? { important: PLAIN_IMPORTANT, interesting: 0, toModel: PLAIN_IMPORTANT, interests: true } : { ...SHARED_PICK, toModel: PLAIN_IMPORTANT, interesting: PLAIN_INTERESTING };
  const picked = shownStories(stories, quotes, opts);
  let interesting = 0;
  return picked
    .filter((s) => s.kind === "important" || interests || ++interesting <= PLAIN_INTERESTING)
    .sort((a, b) => (interests ? 0 : Number(a.kind === "interesting") - Number(b.kind === "interesting")))
    .map((s) => withDiffer<PlainStory>({ id: s.id, kind: s.kind, title: s.members[0].title, headId: s.members[0].id, outlets: s.outlets, at: s.lastSeen, links: links(s), symbols: marketsOf(s, [...quotes, ...macro]) }, s.members));
}

/** V_54: a briefing with fewer AI cards than this gets plain stories below them, */
export const FEW_CARDS = 4;
/** up to as many stories as a full one has. */
export const FULL_BRIEFING = SHARED_PICK.important + SHARED_PICK.interesting;

/** The best stories no card tells: none that shares a report or its subject with a card. Empty when there are cards enough. */
export function fillStories(stories: Story[], cards: Pick<StoryCard, "memberIds">[], quotes: Quote[], macro: Quote[] = [], interests = false): PlainStory[] {
  if (cards.length >= FEW_CARDS) return [];
  const ids = new Set(cards.flatMap((c) => c.memberIds));
  const told = stories.filter((s) => s.members.some((m) => ids.has(m.id)));
  const rest = stories.filter((s) => !told.includes(s) && !told.some((x) => relatedStories(x, s)));
  return plainStories(rest, quotes, macro, interests).slice(0, FULL_BRIEFING - cards.length);
}
