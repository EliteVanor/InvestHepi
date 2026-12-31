/** German pages say "du", French ones "vous", Spanish ones "tú" (V_42: eight German lines said "Sie"). One tone in every file that holds words. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = path.join(__dirname, "../../src");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? files(path.join(dir, f)) : /\.tsx?$/.test(f) ? [path.join(dir, f)] : []));
/** The German part of a file: a file of its own, or the block after `de: {` in a file that holds all languages. */
function german(file: string): string {
  const s = readFileSync(file, "utf8");
  if (/[\\/]de\.ts$/.test(file)) return s;
  const at = s.search(/^ {2}de: ?\{/m);
  return at < 0 ? "" : s.slice(at, at + s.slice(at).search(/^ {2}\},?$/m));
}
// "Sie" inside a sentence is always the formal "you". At its start it can be "she", "it" or "they", so there the verb and the forms of "Ihr" decide.
const FORMAL = [/[a-zäöüß,] (Sie|Ihr|Ihre|Ihrer|Ihren|Ihrem|Ihres|Ihnen)\b/, /\bSie (haben|erhalten|bekommen|möchten)\b(?! (mehr|weniger))/, /\b[A-ZÄÖÜ][a-zäöü]+en Sie\b/, /"(Ihr|Ihre) (Markt|Konto|Liste|Zeit|Land)\b/];
let seen = 0;
for (const f of files(root)) {
  const text = german(f);
  if (!text) continue;
  seen++;
  for (const line of text.split("\n")) for (const r of FORMAL) assert.ok(!r.test(line), `${path.relative(root, f)}: formal German: ${line.trim().slice(0, 160)}`);
}
assert.ok(seen >= 8, `only ${seen} files with German words found`);
// Chinese says "你" (V_61: 17 lines said "您", one of them in the emails).
for (const f of files(root)) assert.ok(!readFileSync(f, "utf8").includes("您"), `${path.relative(root, f)}: formal Chinese`);
console.log("ONE TONE OK");
