/** Short dates end in a full stop in some languages ("Dez.", "12. 23."), and so does the sentence around them: one is enough. Every sentence built from a date goes through here. */
export const oneStop = (s: string) => s.replace(/\.\.(?=\s|$)/g, ".");
/** Sentences behind each other. A Chinese or Japanese full stop brings its own space (V_61). */
export const inARow = (list: string[]) => list.filter(Boolean).join(" ").replace(/([。！？]) /g, "$1");
/** A sentence with its blanks filled, for words that are not in the i18n files. */
export const fillIn = (s: string, vars: Record<string, string | number>) => oneStop(s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")));
