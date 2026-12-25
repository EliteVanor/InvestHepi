/**
 * V_48: when a card changes what it said. Three ways, and the reader is told which:
 *   code    a figure of the older text and one of the newer text count the same thing and differ (differ.ts)
 *   ai      the model, which sees what readers were last told, says that it was wrong
 *   person  the owner wrote it, most often after a reader's report
 * A changed figure can be newer news or a mistake of ours; code cannot tell, so the words never claim one of them. Moves of a market are
 * left out: they change all day. So is a count of dead or hurt people that grew. Kept on the card, and for 30 days in one list for `/corrections`. Pure.
 */
import { agree, apart, clearFigures, type Figure, isMove, onlyNewer, sameThing } from "./differ";
import { sentencesOf } from "./cite";
import { namedIn } from "./thread";
import type { StoryCard } from "./types";

export type FixBy = "code" | "ai" | "person";
export interface Fix {
  at: string;
  by: FixBy;
  /** `code`: the older words and the newer ones. */
  was?: string;
  now?: string;
  /** `ai` and `person`: one or two sentences. */
  text?: string;
  /** `person`: the language the owner wrote in. */
  lang?: string;
}
export interface Correction extends Fix {
  section: string;
  id: string;
  title: string;
  /** The language of the words, and of the title when it is another one. */
  lang: string;
  titleLang?: string;
}
export const FIX_DAYS = 30;
export const MOST_FIXES = 200;
/** On one card, the newest first. */
export const MOST_ON_CARD = 3;

/** Figures that say something of their own in a card's text, each with the names in its sentence. */
const figuresIn = (c: Pick<StoryCard, "what" | "why">) => {
  const parts = [...sentencesOf(c.what), ...sentencesOf(c.why)];
  const clear = clearFigures(parts);
  return parts.flatMap((p) => clearFigures([p]).filter((f) => !isMove(f) && clear.some((g) => g.unit === f.unit && g.words === f.words)).map((f) => ({ ...f, names: namedIn(p) })));
};

/** A figure that the card gave and now gives differently. */
export function changedFigure(old: Pick<StoryCard, "what" | "why">, next: Pick<StoryCard, "what" | "why">): { was: string; now: string } | null {
  const after = figuresIn(next);
  // The old figure stands in the new text as well ("12 on Monday, 15 now"): nothing was taken back.
  const still = (f: Figure) => after.some((g) => g.unit === f.unit && agree(f, g));
  for (const f of figuresIn(old)) {
    if (still(f)) continue;
    const g = after.find((x) => sameThing(f, x) && !onlyNewer(f, x) && !apart(f.names.p, x.names.p) && !apart(f.names.n, x.names.n));
    if (g) return { was: f.words, now: g.words };
  }
  return null;
}

/** The new card with what it changed, and what older versions had changed. `said`: the model's own sentence, already checked. */
export function withFixes(next: StoryCard, old: StoryCard | undefined, said?: string): { card: StoryCard; fix: Fix | null } {
  if (!old || old.id !== next.id || old.explainedAt >= next.explainedAt) return { card: next, fix: null };
  const changed = changedFigure(old, next);
  const fix: Fix | null = said ? { at: next.explainedAt, by: "ai", text: said } : changed ? { at: next.explainedAt, by: "code", ...changed } : null;
  const fixes = [...(fix ? [fix] : []), ...(old.fixes ?? [])].slice(0, MOST_ON_CARD);
  return { card: fixes.length ? { ...next, fixes } : next, fix };
}

/** The list with new entries, newest first, without the ones past their days. */
export function addFixes(had: Correction[] | null, add: Correction[], now: Date): Correction[] {
  const from = new Date(now.getTime() - FIX_DAYS * 86400_000).toISOString();
  const same = (a: Correction, b: Correction) => a.section === b.section && a.id === b.id && a.at === b.at && a.by === b.by;
  return [...add, ...(had ?? []).filter((x) => !add.some((y) => same(x, y)))].filter((c) => c.at >= from).sort((a, b) => b.at.localeCompare(a.at)).slice(0, MOST_FIXES);
}

/** Cards with what the owner wrote about them, laid over when a briefing is read: the stored briefing and its translations stay as they are. */
export function layFixes<T extends Pick<StoryCard, "id" | "fixes">>(cards: T[], section: string, list: Correction[] | null): T[] {
  const own = (list ?? []).filter((c) => c.by === "person" && c.section === section);
  if (!own.length) return cards;
  return cards.map((card) => {
    const mine = own.filter((c) => c.id === card.id).map(({ at, by, text, lang }): Fix => ({ at, by, text, lang }));
    return mine.length ? { ...card, fixes: [...mine, ...(card.fixes ?? []).filter((f) => f.by !== "person")].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MOST_ON_CARD) } : card;
  });
}
