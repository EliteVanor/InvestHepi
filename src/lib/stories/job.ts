/**
 * One story run (v19b design section 6): cluster the scope's headlines (ids carry over), pick what to
 * show, explain only the stories without a fresh card (one AI call), save the new cards and the run.
 * `buildDigest` calls this where it called `analyze`; if the AI call fails it throws and the caller
 * falls back to the rule-based briefing (the stored AI briefing and its cards are kept).
 */
import type { Route } from "../llm";
import { cachedCards } from "../translate";
import type { Analysis, CalendarEvent, NewsItem, Quote, SectionId } from "../types";
import type { Story } from "./cluster";
import { termForSlug } from "../terms/ids";
import { conceptSlug, loadConcepts, writeConcepts } from "./concepts";
import { withDiffer } from "./differ";
import { type Correction, withFixes } from "./fixes";
import { keepCorrections } from "./corrections";
import { explainStories } from "./explain";
import { INTERESTS_PICK, SHARED_PICK, pickForRun, selectCards, storyCompanies } from "./pick";
import { asideOf, prefetch } from "../store";
import { linkSection } from "./link";
import { indexKey, indexStories, loadCards, loadRun, runKey, saveCards, saveRun, type RunRecord } from "./store";
import { signOfNews } from "./thread";
import { keepThreads, loadThreads, threadsKey } from "./threads";
import type { Made, StoryCard, StoryScope } from "./types";

export interface StoryRun {
  /** Shown cards in rank order: kept (fresh) and newly explained ones. */
  cards: StoryCard[];
  bigPicture: string[];
  /** `sourceIds` index `news`. */
  movers: Analysis["movers"];
  watch: string[];
  provider: string;
  note?: string;
  leftOut: string[];
  made: Made;
  /** The headlines the movers' `sourceIds` point into: the explained (or shown) stories' members, in story order. */
  news: NewsItem[];
  /** Every shown card's member headlines not already in `news` (kept cards' sources), in card order. */
  shownNews: NewsItem[];
  /** Ids of the stories sent to the model this run (empty when every shown card was fresh). */
  explained: string[];
}

export interface RunOpts {
  section: SectionId;
  /** The scope's headlines as fetched (every outlet's copy, not one per story). */
  headlines: NewsItem[];
  route: Route;
  now: Date;
  market: { quotes: Quote[]; macro?: Quote[]; sectors?: Quote[] };
  calendar: CalendarEvent[];
  trigger?: "slot" | "big";
  /** Big-story run: explain only these stories (shown even if they are not in the top picks); the rest of the run is unchanged. */
  only?: string[];
}

/** The Vietnam section is written in Vietnamese; everything else in English. */
export const storyLang = (section: SectionId): "en" | "vi" => (section === "vn" ? "vi" : "en");
const pickOpts = (scope: StoryScope) => (scope.startsWith("ib:") ? INTERESTS_PICK : SHARED_PICK);
const members = (stories: Story[]) => stories.flatMap((s) => s.members);

/** Big-story run: explain only the named stories (offered even when they are not candidates); other stale candidates keep their old card and are named as covered. */
function bigStoryPlan(p: ReturnType<typeof pickForRun>, stories: Story[], cards: Record<string, StoryCard>, only: string[]) {
  const ids = new Set(only);
  const extra = stories.filter((s) => ids.has(s.id) && !p.candidates.includes(s));
  return {
    candidates: [...extra, ...p.candidates],
    explain: [...extra, ...p.explain].filter((s) => ids.has(s.id)),
    skipped: p.explain.filter((s) => !ids.has(s.id) && cards[s.id]).map((s) => cards[s.id].title),
  };
}

/** How many earlier "what happened" lines a card keeps (each is translated with the card, so this caps the cost). */
export const EARLIER_MAX = 2;

/**
 * A re-explained card keeps what the previous card said ("story so far"), newest first. The old line goes in
 * only when it differs from the new one; an unchanged line keeps the old card's list as it was.
 */
export function carryEarlier(next: StoryCard, old: StoryCard | undefined): StoryCard {
  if (!old || old.id !== next.id || old.explainedAt >= next.explainedAt) return next;
  const before = old.earlier ?? [];
  const same = old.what.trim() === next.what.trim();
  const earlier = (same ? before : [{ at: old.explainedAt, what: old.what }, ...before]).slice(0, EARLIER_MAX);
  return earlier.length ? { ...next, earlier } : next;
}

export async function runStories(scope: StoryScope, o: RunOpts): Promise<StoryRun> {
  // The index, the last run and the section's threads in one command.
  // V_50: a briefing written while the database is away has no past and leaves nothing for later: no threads, corrections or new words.
  const alone = !!asideOf();
  const shared = alone ? null : linkSection(scope);
  await prefetch([indexKey(scope), runKey(scope), ...(shared ? [threadsKey(shared)] : [])]);
  const threads = shared ? await loadThreads(shared) : null;
  const stories = await indexStories(scope, o.headlines, o.now);
  const prev = await loadRun(scope);
  const quotes = o.market.quotes;
  const cards = await loadCards(scope, prev?.cardIds ?? [], o.now);
  const opts = pickOpts(scope);
  const picked = pickForRun(stories, cards, quotes, o.now, opts);
  const { keep } = picked;
  const { candidates, explain, skipped } = o.only ? bigStoryPlan(picked, stories, cards, o.only) : { ...picked, skipped: [] as string[] };

  // One AI call per run (owner Q14): new and stale stories get cards; fresh ones are only named, so the big
  // picture, movers and watch line always come from today's data.
  // Candidates mode (owner Q16): the model picks the most important among the candidates and scores them;
  // a big-story run explains only its story.
  const want = o.only ? undefined : { important: opts.important, interesting: opts.interests ? 0 : opts.interesting };
  const told = Object.fromEntries(explain.flatMap((s) => (cards[s.id]?.what ? [[s.id, cards[s.id].what]] : [])));
  const r = await explainStories({ scope, section: o.section, stories: explain, told, covered: [...keep.map((c) => c.title), ...skipped], want, market: o.market, calendar: o.calendar, lang: storyLang(o.section), now: o.now }, o.route);
  // The built-in glossary explains its own words (V_34): AI writes only the others.
  const terms = r.cards.flatMap((c) => c.concepts);
  const builtIn = terms.map(conceptSlug).filter(termForSlug);
  const slugs = alone ? [] : await writeConcepts(terms.filter((t) => !termForSlug(conceptSlug(t))), storyLang(o.section), o.route, o.now, scope === o.section).catch(() => [] as string[]);
  // A chip only for a concept that has a card (the daily cap or a failed call leaves some unwritten).
  const written = new Set([...builtIn, ...slugs]);
  const signs = new Map(explain.map((s) => [s.id, signOfNews(s.members)] as const));
  const found: Correction[] = [];
  const rewritten = r.cards.map((c) => {
    const next = carryEarlier({ ...c, concepts: c.concepts.filter((t) => written.has(conceptSlug(t))) }, cards[c.id]);
    const { card, fix } = withFixes(next, cards[c.id], r.corrections[c.id]);
    if (fix && shared) found.push({ ...fix, section: shared, id: card.id, title: card.title, lang: card.lang });
    return card;
  });
  const threaded = shared ? await keepThreads(shared, threads, rewritten, signs, o.now) : rewritten;
  const reports = new Map(stories.map((s) => [s.id, s.members] as const));
  // A card kept from an earlier run is looked at again: more outlets may have reported since.
  const compared = (c: StoryCard) => withDiffer(c, reports.get(c.id));
  const fresh = threaded.map(compared);
  await saveCards(fresh);
  if (found.length) await keepCorrections(found, o.now);
  // Owner decision 13: World and US concepts are pre-translated into Vietnamese now (cached for good), so Vietnamese
  // readers never wait. Vietnam is written in Vietnamese and interest sets translate on read. Never throws.
  if (slugs.length && (scope === "world" || scope === "us")) await loadConcepts(slugs, "vi").catch(() => []);
  const sent = explain.filter((s) => !r.leftOut.includes(s.id));
  const run = { bigPicture: r.bigPicture, movers: r.movers, watch: r.watch, provider: r.provider, note: r.note, leftOut: r.leftOut, made: r.made, news: members(sent) };

  const byId = new Map([...Object.values(cards), ...keep, ...fresh].map((c) => [c.id, c] as const));
  // A candidate whose new card was dropped (or left out) keeps its previous card, if any; then the quota by importance.
  const companies = new Map(candidates.map((s) => [s.id, storyCompanies(s, quotes)] as const));
  const ordered = selectCards(candidates.flatMap((s) => (byId.has(s.id) ? [byId.get(s.id)!] : [])), opts, new Set(o.only ?? []), companies).map(compared);
  const record: RunRecord = {
    at: o.now.toISOString(),
    cardIds: ordered.map((c) => c.id),
    bigPicture: run.bigPicture,
    watch: run.watch,
    provider: run.provider,
  };
  await saveRun(scope, record);
  const inNews = new Set(run.news.map((n) => n.id));
  const shownIds = new Set(record.cardIds);
  const shownNews = members(candidates.filter((s) => shownIds.has(s.id))).filter((n) => !inNews.has(n.id) && (inNews.add(n.id), true));
  return { ...run, cards: ordered, shownNews, explained: explain.map((s) => s.id) };
}

/** The latest run's cards (in order, with any cached translation into `lang`) and big picture. */
export async function readStories(scope: StoryScope, lang: string): Promise<{ cards: StoryCard[]; bigPicture: string[] } | null> {
  const run = await loadRun(scope);
  if (!run) return null;
  const cards = await loadCards(scope, run.cardIds);
  return { cards: await cachedCards(run.cardIds.flatMap((id) => (cards[id] ? [cards[id]] : [])), lang), bigPicture: run.bigPicture };
}
