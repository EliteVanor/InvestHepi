/** V_45: what /api/tell answers. Browser-safe. */
import type { TellTo } from "./make";
import type { PageTo } from "./path";
import type { TellWords } from "./words";

export interface TellAnswer {
  title: string;
  /** The language the story itself is in (there may be no translation yet). */
  written: string;
  text: Record<TellTo, string>;
  /** The address each version is sent with, and the pages to open from here. */
  send: Record<TellTo, string>;
  open: Record<PageTo, string>;
  words: TellWords;
}
