/**
 * V_34: finds glossary words in a text. Pure, no DOM. Whole words only (Latin and Vietnamese letters: "Fed" is not
 * in "federal"; Chinese, Japanese and Korean have no spaces, so a word may touch its neighbours), the longest
 * form wins ("bond yield" before "bond"), and `stops` hold a form but mean something else.
 * A form that starts with a capital is matched as written ("Fed", never "fed up"); others also at a sentence start.
 */
import { TERM_IDS, type TermFile, type TermId } from "./ids";

/** A letter or digit of an alphabet that puts spaces between words. */
const WORD = "A-Za-z0-9\\u00C0-\\u024F\\u1E00-\\u1EFF";
const wordChar = new RegExp(`[${WORD}]`);

export interface Finder {
  re: RegExp;
  ids: Map<string, TermId | null>;
}
export interface Piece {
  text: string;
  id?: TermId;
}

const plainSpaces = (s: string) => s.replace(/[\s\u00a0\u202f]+/g, " ").replace(/’/g, "'");
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function pattern(form: string): string {
  const first = form.charAt(0);
  const upper = first.toUpperCase();
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ /g, "[\\s\\u00a0\\u202f]+").replace(/'/g, "['’]");
  const head = upper !== first && upper.length === 1 ? `[${first}${upper}]` : esc(first);
  return head + esc(form.slice(1)) + (wordChar.test(form.slice(-1)) ? `(?![${WORD}])` : "");
}

/** One search for a whole language. `loose` adds the everyday forms (the glossary's own pages). */
export function makeFinder(file: TermFile, loose = false): Finder {
  const ids = new Map<string, TermId | null>();
  for (const s of file.stops ?? []) ids.set(s, null);
  for (const id of TERM_IDS) for (const f of [...file.terms[id].forms, ...(loose ? (file.terms[id].loose ?? []) : [])]) if (!ids.has(f)) ids.set(f, id);
  const forms = [...ids.keys()].sort((a, b) => b.length - a.length);
  return { re: new RegExp(forms.map(pattern).join("|"), "g"), ids };
}

/** Marks per card: more would make the text harder to read, not easier. */
export const MARKS_MAX = 6;

/**
 * `text` cut into plain and marked pieces. `seen` holds the terms already marked on this card and is added to, so
 * each is marked at its first use only.
 */
export function markTerms(text: string, f: Finder, seen: Set<TermId>, max = MARKS_MAX): Piece[] {
  const t = text.normalize("NFC");
  const out: Piece[] = [];
  let from = 0;
  f.re.lastIndex = 0;
  for (let m = f.re.exec(t); m; m = f.re.exec(t)) {
    const hit = m[0];
    // No lookbehind (older Safari can't read it): the letter before is checked here.
    if (m.index > 0 && wordChar.test(hit.charAt(0)) && wordChar.test(t.charAt(m.index - 1))) {
      f.re.lastIndex = m.index + 1;
      continue;
    }
    const key = plainSpaces(hit);
    const id = f.ids.get(key) ?? f.ids.get(lowerFirst(key));
    if (!id || seen.has(id) || seen.size >= max) continue;
    seen.add(id);
    if (m.index > from) out.push({ text: t.slice(from, m.index) });
    out.push({ text: hit, id });
    from = m.index + hit.length;
  }
  if (from < t.length || !out.length) out.push({ text: t.slice(from) });
  return out;
}

/** Search text: no accents, no case, "đ" is "d"; Chinese, Japanese and Korean stay as they are. */
export const foldSearch = (s: string) =>
  s.toLowerCase().replace(/đ/g, "d").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’'"“”().,/\-–−]/g, " ").replace(/\s+/g, " ").trim();
