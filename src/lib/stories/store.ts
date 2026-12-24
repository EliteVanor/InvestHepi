/**
 * Story storage (v19b design section 6). The key layout is the contract:
 *
 *   stories:<scope>          the story index (ids and their headline ids), written by the tick and by runs
 *   story:<scope>:<id>       one explained card, 3 days
 *   stories:<scope>:run      the latest run: the shown card ids in order, big picture, watch, provider
 */
import { getJSON, getMany, setJSON } from "../store";
import type { NewsItem } from "../types";
import { clusterStories, toIndex, type Story, type StoryIndex } from "./cluster";
import type { StoryCard, StoryScope } from "./types";

export const CARD_TTL_SEC = 3 * 86400;

export const indexKey = (scope: StoryScope) => `stories:${scope}`;
export const cardKey = (scope: StoryScope, id: string) => `story:${scope}:${id}`;
export const runKey = (scope: StoryScope) => `stories:${scope}:run`;

export interface RunRecord {
  at: string;
  cardIds: string[];
  bigPicture: string[];
  watch: string[];
  provider: string;
}

/**
 * The one place that clusters a scope's headlines: ids carry over from the saved index (a story that
 * shares a headline with a previous one keeps its id), and the new index is saved. Used by the headline
 * tick and by every story run. `before`: the saved index, when the caller has read it with others in one command.
 */
export async function indexStories(scope: StoryScope, items: NewsItem[], now: Date, before?: StoryIndex | null): Promise<Story[]> {
  const prev = before !== undefined ? before : await getJSON<StoryIndex>(indexKey(scope)).catch(() => null);
  const stories = clusterStories(items, prev, now);
  // Saved only when it changed (the headline tick re-clusters every 15 min, and most ticks find the same stories).
  const next = toIndex(stories, now);
  if (stories.length && JSON.stringify(next.stories) !== JSON.stringify(prev?.stories)) await setJSON(indexKey(scope), next).catch(() => {});
  return stories;
}

export async function saveCards(cards: StoryCard[]): Promise<void> {
  await Promise.all(cards.map((c) => setJSON(cardKey(c.scope as StoryScope, c.id), c, CARD_TTL_SEC)));
}

/** Cards by id; a local file store keeps expired keys, so cards past 3 days are ignored here too. */
export async function loadCards(scope: StoryScope, ids: string[], now = new Date()): Promise<Record<string, StoryCard>> {
  const out: Record<string, StoryCard> = {};
  if (!ids.length) return out;
  // One MGET for all of them (one billed command): a scope holds ~100 stories, and a GET each was most of the app's Redis use.
  const found = await getMany<StoryCard>(ids.map((id) => cardKey(scope, id))).catch(() => [] as (StoryCard | null)[]);
  for (const c of found) if (c && now.getTime() - new Date(c.explainedAt).getTime() < CARD_TTL_SEC * 1000) out[c.id] = c;
  return out;
}

export const loadRun = (scope: StoryScope) => getJSON<RunRecord>(runKey(scope)).catch(() => null);
export const saveRun = (scope: StoryScope, r: RunRecord) => setJSON(runKey(scope), r, CARD_TTL_SEC);
