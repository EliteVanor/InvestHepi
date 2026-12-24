/** V_44: what the search answers. Shared by the server and the browser. */
import type { SearchHit } from "../search";
import type { LinkSection } from "../stories/link";

/** In the order they stand when two groups answer equally well. */
export const KINDS = ["day", "word", "company", "page", "calendar", "story", "headline"] as const;
export type Kind = (typeof KINDS)[number];

export interface Row {
  id: string;
  title: string;
  /** The language of the title when it is not the reader's. */
  lang?: string;
  /** One line under the title, in the reader's language. */
  sub?: string;
  href: string;
  /** Leaves the site. */
  away?: boolean;
  /** A story's or a headline's time (ISO), or a calendar day. */
  at?: string;
  date?: string;
  section?: LinkSection;
  source?: string;
  hit?: SearchHit;
}
export interface Group {
  kind: Kind;
  rows: Row[];
}
/** How much was searched, for "nothing found". */
export type Looked = Record<Exclude<Kind, "day">, number>;
export interface Found {
  groups: Group[];
  /** Nothing has this name: the rows are what is one wrong letter away. */
  near: boolean;
  /** Nothing at all was found: the closest names we know. */
  closest: Row[];
  looked: Looked;
  /** False: no earlier day is stored (or the store refuses), so only live headlines could be searched. */
  stored: boolean;
}

export const SPANS = [1, 7, 14] as const;
export type Span = (typeof SPANS)[number];
export interface Ask {
  q: string;
  lang: string;
  tz?: string;
  /** For stories and headlines. */
  section?: LinkSection;
  days?: Span;
}
export const MOST_TYPED = 60;
