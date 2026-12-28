/** Story pipeline types (v19b design, docs/dev-notes/DESIGN-v19b.md sections 1 and 4). */
import type { Direction } from "../types";
import type { Cites } from "./cite";
import type { Differ } from "./differ";
import type { Fix } from "./fixes";

export type { Story, StoryIndex } from "./cluster";

/** Where a story run belongs: a shared section, or one interest set (`ib:<hash>`). */
export type StoryScope = "world" | "us" | "vn" | `ib:${string}`;

/** A story without AI (V_33): what the outlets published, grouped. `headId` is its headline in Digest.news (which may be translated). */
export interface PlainStory {
  id: string;
  kind: "important" | "interesting";
  title: string;
  headId: string;
  outlets: string[];
  at: string;
  links: { source: string; title: string; link: string; at: string }[];
  symbols: string[];
  /** V_48: outlets that give different figures for one thing (differ.ts). */
  differ?: Differ;
}

/**
 * V_54: one AI run counted. `offered` stories went to the model, it wrote about `written` of them; of those `noSource` named none of the
 * story's own reports and `cut` lost "what happened" to the number check, over these `numbers`. What is still missing had no story or a second card.
 */
export interface Made {
  offered: number;
  written: number;
  noSource: number;
  cut: number;
  numbers: string[];
}

/** V_47: the story goes on from an earlier day: its thread, how many steps came before this version, and when it began. */
export interface ThreadMark {
  id: string;
  n: number;
  since: string;
}

/** One explained story, as the page shows it. Numbers in `markets` come from the price snapshot, never the model. */
export interface StoryCard {
  id: string;
  scope: string;
  kind: "important" | "interesting";
  lang: string;
  explainedAt: string;
  outletsAtExplain: number;
  title: string;
  outlets: string[];
  what: string;
  why: string;
  markets: { symbol: string; direction: Direction; changePct?: number; text: string }[];
  world: string;
  past: { id: string; different: string } | null;
  watch?: string;
  concepts: string[];
  memberIds: string[];
  /**
   * V_27 "story so far": what this card said before it was last re-explained (newest first, at most
   * EARLIER_MAX), each with when it was written. Set by the run, never by the model.
   */
  earlier?: { at: string; what: string }[];
  /** Set by the run (threads.ts), never by the model. */
  thread?: ThreadMark;
  /** V_48: which report each sentence of `what` and `why` comes from. Older cards have none. */
  cites?: Cites;
  /** V_48: what this card changed of what it had said, newest first (fixes.ts). */
  fixes?: Fix[];
  /** V_48: outlets that give different figures for one thing. Set by the run, never by the model. */
  differ?: Differ;
  /** The model's importance, 1-5 (5 = matters to most readers today); cards written before it count as 3. */
  importance?: number;
}
