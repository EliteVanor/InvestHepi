/**
 * V_48: where each sentence of a card comes from. The model ends a sentence with the [id] of the headline it used; code takes the ids out of
 * the text, drops every one that is not a report of this story, and sees that a figure points to a report that has it (explain.ts). The card
 * keeps numbers into its own short list of reports, so a source opens from a story page too, after the briefing is gone. Pure, browser-safe.
 */
export interface Ref {
  id: string;
  source: string;
  link: string;
}
/** `what[2]` = [0, 1]: the third sentence comes from `refs[0]` and `refs[1]`. */
export interface Cites {
  refs: Ref[];
  what: number[][];
  why: number[][];
}
export const MOST_CITES = 3;

/** An abbreviation or an initial ends no sentence: "The U.S. cut", "Mr. Lee", "St. Louis". */
const SHORT = /(?:^|[\s("“])(?:(?:\p{L}\.)+|(?:Mr|Mrs|Ms|Dr|St|No|vs|Inc|Corp|Co|Ltd|Jr|Sr|Gov|Sen|Rep|Gen|Prof|TP|TS|PGS|GS|ThS|Mt|approx|z\.B|d\.h|bzw|ca|etc|M|Mme|Sra?|Sres|EE\. ?UU)\.)$/iu;
/** The sentences of a text, each with the space after it: joined they are the text again. Works for 。 without a space. */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?…]+["”»’')\]]*\s+|[。！？]+["”」』）]*\s*/gu)) {
    const end = m.index + m[0].length;
    const next = text.slice(end, end + 1);
    if (!next) break;
    // "in the U.S. The bank": an abbreviation can end a sentence too, but a wrong cut costs more than a missed one.
    if (/^\./.test(m[0]) && (SHORT.test(text.slice(from, m.index + 1)) || /^\p{Ll}/u.test(next))) continue;
    out.push(text.slice(from, end));
    from = end;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

const MARK = /\s*[[(【]\s*(?:ids?:?\s*)?((?:[a-z0-9]{4,12})(?:\s*[,;\s]\s*[a-z0-9]{4,12})*)\s*[\])】]/g;
/** An id has a digit or is one of the ids that were given: "(tariff)" stays in the text. */
const idsIn = (s: string, known: Set<string>) => {
  const all = s.split(/[,;\s]+/).filter(Boolean);
  return all.length && all.every((x) => known.has(x) || (/\d/.test(x) && /[a-z]/.test(x) && x.length >= 5)) ? all : null;
};
/** The text without marks, sentence by sentence, with the ids that stood in each. `known`: every id the model was given. */
export function readMarks(text: string, known: Set<string>): { text: string; ids: string[] }[] {
  // A mark after the full stop belongs to the sentence before it.
  const inside = text.replace(/([.!?。！？]["”»]?)((?:\s*\[[a-z0-9,;\s]{4,60}\])+)/g, (_, end: string, marks: string) => `${marks}${end}`);
  return sentencesOf(inside).flatMap((s) => {
    const ids: string[] = [];
    const bare = s.replace(MARK, (whole, inner: string) => {
      const got = idsIn(inner, known);
      if (!got) return whole;
      ids.push(...got);
      return "";
    });
    const t = bare.replace(/\s+([.,;:!?。])/g, "$1").trim();
    return t && /[\p{L}\d]/u.test(t) ? [{ text: t, ids: [...new Set(ids)] }] : [];
  });
}
/** Any mark that is still in a text that carries no sources (a title, a market line). */
export const withoutMarks = (text: string, known: Set<string>) => readMarks(text, known).map((s) => s.text).join(" ");

/**
 * Which sources stand after which sentence of a text as it is shown. A translation can have another number of sentences: then all of them
 * stand at the end, because a source after the wrong sentence is worse.
 */
export function placeCites(text: string, cites: number[][]): { text: string; refs: number[] }[] {
  const s = sentencesOf(text);
  const all = [...new Set(cites.flat())].sort((a, b) => a - b);
  if (!all.length) return [{ text, refs: [] }];
  return s.length === cites.length ? s.map((x, i) => ({ text: x, refs: cites[i] })) : [{ text, refs: all }];
}
