/**
 * V_44: how the search compares what was typed with a name or a text. Pure, for the server and the browser. No accents, no capitals,
 * full-width letters are the normal ones; Chinese, Japanese and Korean stay as they are.
 */
import { foldSearch } from "../terms/match";

export const foldText = (s: string) => foldSearch(s.normalize("NFKC").replace(/[*?!:;<>[\]{}|·・、。「」『』~`]/g, " "));
const joined = (s: string) => s.replace(/ /g, "");
/** Scripts without spaces between words: a match may start anywhere. */
const WHOLE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

/** Name matches, best first. Everything under NAMED is a guess or a match inside a word. */
export const EXACT = 100;
export const NAMED = 50;
/** One wrong letter. */
export const OFF_BY_ONE = 30;

/** How well one folded name answers the folded question; 0 = not at all. */
export function scoreName(name: string, q: string): number {
  if (!name || !q) return 0;
  if (name === q) return EXACT;
  const [n, k] = [joined(name), joined(q)];
  if (n === k) return 95;
  if (name.startsWith(`${q} `)) return 84;
  if (n.startsWith(k)) return 78;
  if (` ${name}`.includes(` ${q}`)) return 64;
  const words = q.split(" ");
  if (words.length > 1 && words.every((w) => ` ${name}`.includes(` ${w}`) || (WHOLE.test(w) && name.includes(w)))) return 56;
  if (WHOLE.test(k) ? k.length >= 2 && n.includes(k) : k.length >= 4 && n.includes(k)) return WHOLE.test(k) ? 54 : 36;
  return 0;
}
/** The best of several names; they must be folded already. */
export const scoreNames = (names: readonly string[], q: string) => names.reduce((best, n) => Math.max(best, scoreName(n, q)), 0);

/** "ETF (exchange-traded fund)" is known by three names: all of it, the part outside and the part inside the brackets. */
export function namesOf(...raw: (string | undefined)[]): string[] {
  const out = new Set<string>();
  for (const s of raw) {
    if (!s) continue;
    const m = s.normalize("NFKC").match(/^(.*?)\(([^)]*)\)(.*)$/);
    for (const x of m ? [s, `${m[1]} ${m[3]}`, m[2]] : [s]) {
      const f = foldText(x);
      if (f) out.add(f);
    }
  }
  return [...out];
}

/** Every word typed stands in the text (at the start of a word): a story or a headline is found by its words, not by its name. */
export function hasWords(text: string, q: string): boolean {
  const t = ` ${text} `;
  // Very short words must be whole ones: "ai" is not in "aid".
  return q.split(" ").every((w) => (WHOLE.test(w) ? t.includes(w) : w.length < 3 ? t.includes(` ${w} `) : t.includes(` ${w}`)));
}

/** Korean syllables come apart into their letters: one wrong letter there is one wrong letter, not one of two. */
const letters = (s: string) => (/[\uac00-\ud7af]/.test(s) ? s.normalize("NFD") : s);
/** Letters to change, add, drop or swap to get from one word to the other; stops counting above `most`. */
export function wrongLetters(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > most) return most + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}
/** Long enough for one wrong letter to be told from another word. */
const longEnough = (s: string) => letters(s).length >= (/[\u3040-\u30ff\u3400-\u9fff]/.test(s) ? 3 : 4);

/** The fewest wrong letters between the question and a name, its words, or (while somebody is typing) its beginning. `most` + 1 = too many. */
export function lettersOff(name: string, q: string, most: number): number {
  const k = letters(joined(q));
  if (!longEnough(joined(q))) return most + 1;
  let best = wrongLetters(letters(joined(name)), k, most);
  if (best === 0) return 0;
  const words = name.split(" ");
  const asked = q.split(" ").length;
  // The same number of words, anywhere in the name: "wells fargi" in "wells fargo & company".
  for (let i = 0; i + asked <= words.length; i++) best = Math.min(best, wrongLetters(letters(words.slice(i, i + asked).join("")), k, most));
  const whole = letters(joined(name));
  if (k.length >= 5 && whole.length > k.length) best = Math.min(best, wrongLetters(whole.slice(0, k.length), k, most));
  return best;
}
export const oneOff = (names: readonly string[], q: string) => names.some((n) => lettersOff(n, q, 1) === 1);

/** How far a question may be from a name that is offered instead: about one letter in three. */
export const farthest = (q: string) => Math.min(3, Math.max(1, Math.floor(letters(joined(q)).length / 3)));
