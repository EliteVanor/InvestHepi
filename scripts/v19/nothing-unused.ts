/**
 * V_63: nothing stays behind when the code that needed it goes. A word that no page asks for is still translated into 8 languages and still sent
 * to phones, a style that no element has is still downloaded, and a function that only a test calls looks alive for ever (the briefing call of
 * v18 stayed for 45 rounds that way: 600 lines, kept green by four tests).
 * Read from the text of the source, so a name built at run time must be listed here.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { en } from "../../src/lib/i18n/en";
import { enMore } from "../../src/lib/i18n/en-more";
import { LINK_SECTIONS } from "../../src/lib/stories/link";
import { NAMED_ZONES } from "../../src/lib/zones";
import { SECTION_STRIPS } from "../../src/lib/config";

const root = path.join(__dirname, "../..");
const walk = (dir: string): string[] => readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const all = new Map(walk("src").filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => [f, read(f)]));
const isWords = (f: string) => /^src\/lib\/i18n\/[a-z]{2}(-more)?\.ts$/.test(f);
const code = [...all].filter(([f]) => /\.tsx?$/.test(f) && !isWords(f));
const text = code.map(([, s]) => s).join("\n");

/* ---- words */
const ACTIONS = ["BUY", "ADD", "HOLD", "WAIT", "TRIM", "SELL", "AVOID"];
const WAYS = ["up", "down", "flat"];
/** Words whose key is put together: the start of the key, and every end that the code can give it. */
const BUILT: Record<string, string[]> = {
  "sec.": ["interests", ...LINK_SECTIONS],
  "mood.": ["risk-on", "risk-off", "mixed", "extreme-fear", "fear", "neutral", "greed", "extreme-greed"],
  "mood.part.": ["momentum", "strength", "breadth", "volatility", "safehaven"],
  "tz.": [...new Set(Object.values(NAMED_ZONES))],
  "read.": ["calm", "quick", "full"].flatMap((r) => [r, `${r}Is`]),
  "dir.": WAYS,
  "act.": ACTIONS,
  "chart.range.": ["5d", "1mo", "6mo", "1y"],
  "strip.": Object.values(SECTION_STRIPS).flat().flatMap((g) => (g.key ? [g.key] : [])),
  "track.": ["ai", "hold"],
  "track.catHint.": ["pre", "mid", "week", "all"],
  "st.store.": ["redis", "file", "ephemeral"],
  "al.op.": ["above", "below", "pct_up", "pct_down"],
  "trend.": ["up", "down", "sideways"],
  "report.": ["fact", "translation", "other"],
  "set.size": ["1", "2", "3"],
  "home.": ["open", "break", "closed", ...WAYS, ...WAYS.map((w) => `${w}Now`)],
  "home.cur.": WAYS,
  // The list in src/lib/find/words.ts asks for each.
  "find.": /KEYS[^=]*= (\[[^\]]*\])/s.exec(all.get("src/lib/find/words.ts")!)![1].match(/"(\w+)"/g)!.map((k) => k.slice(1, -1)),
};
for (const start of Object.keys(BUILT)) assert.ok(text.includes(`\`${start}\${`), `no code builds "${start}..." any more`);
const built = new Set(Object.entries(BUILT).flatMap(([start, ends]) => ends.map((e) => start + e)));
const quoted = new Set([...text.matchAll(/["'`]([a-z][\w-]*\.[\w.-]+)["'`]/gi)].map((m) => m[1]));
const keys = Object.keys({ ...en, ...enMore });
assert.ok(keys.length > 900);
assert.deepEqual(keys.filter((k) => !quoted.has(k) && !built.has(k)), [], "words that no code asks for: remove them in all languages");

/* ---- styles */
const css = [...all].filter(([f]) => f.endsWith(".css")).map(([, s]) => s.replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
const word = (w: string) => new RegExp(`(?<![\\w-])${w}(?![\\w-])`);
const classes = [...new Set([...css.matchAll(/([^{};]+)\{/g)].flatMap((m) => [...m[1].matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((c) => c[1])))];
assert.ok(classes.length > 500);
/** Class names that are put together (`bar i${importance}`). */
const JOINED = new Set(["i2", "i3"]);
assert.deepEqual(classes.filter((c) => !JOINED.has(c) && !word(c).test(text)), [], "styles for a class that no code gives");
const vars = [...new Set([...css.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1]))];
assert.deepEqual(vars.filter((v) => !new RegExp(`var\\(\\s*${v}(?![\\w-])`).test(css + text) && !text.includes(`"${v}"`)), [], "variables that no style uses");
assert.deepEqual([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]).filter((k) => css.split(word(k)).length < 3), [], "movements that no style starts");

/* ---- the pages' own word tables: each member is read somewhere (`w.compareGo`, `w["alone"]`, `const { short } = w`) */
const members = new Set([...text.matchAll(/\.\s*(\w+)/g), ...text.matchAll(/["'`](\w+)["'`]/g), ...[...text.matchAll(/\{([^{}]*)\}\s*(?:=|:)/g)].flatMap((m) => [...m[1].matchAll(/(\w+)/g)])].map((m) => m[1]));
const tables: string[] = [];
const exported: { name: string; file: string }[] = [];
for (const [f, s] of code) {
  const file = ts.createSourceFile(f, s, ts.ScriptTarget.Latest, true);
  for (const node of file.statements) {
    if (ts.isInterfaceDeclaration(node) && /Words$/.test(node.name.text)) for (const m of node.members) if (m.name && ts.isIdentifier(m.name)) tables.push(`${node.name.text}.${m.name.text}`);
    if (!ts.canHaveModifiers(node) || !ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) || ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) continue;
    if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) { if (ts.isIdentifier(d.name)) exported.push({ name: d.name.text, file: f }); }
    else if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name) exported.push({ name: node.name.text, file: f });
  }
}
assert.ok(tables.length > 300, `${tables.length} words in tables`);
assert.deepEqual(tables.filter((t) => !members.has(t.split(".")[1])), [], "words of a page that nothing reads");

/* ---- code */
/** What Next.js calls by name. */
const NEXT = /^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|dynamic|dynamicParams|revalidate|runtime|maxDuration|metadata|viewport|generateMetadata|generateStaticParams|config|contentType|size|alt|middleware)$/;
/** Used by tests and hand-run scripts only, on purpose. Each needs a reason. */
const FOR_TESTS: Record<string, string> = {
  refreshAll: "npm run refresh (scripts/refresh.ts)",
  missingKeys: "i18ntest: every language has every word",
};
/** They put a module back as it was, or fix its clock, between two tests. */
const RESET = /^(reset|clear|forget|set|use)\w*(ForTests?|Cache|Memo|Memory|State)?$/;
const used = new Map<string, number>();
for (const [, s] of code) for (const m of s.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, "").matchAll(/[A-Za-z_$][\w$]*/g)) used.set(m[0], (used.get(m[0]) ?? 0) + 1);
const alone = exported.filter((e) => used.get(e.name)! < 2 && !NEXT.test(e.name) && !(e.name in FOR_TESTS) && !RESET.test(e.name));
assert.deepEqual(alone.map((e) => `${e.name} (${e.file})`), [], "exported, and nothing in src uses it");
for (const n of Object.keys(FOR_TESTS)) assert.ok(exported.some((e) => e.name === n), `${n} is gone: take it off the list`);
console.log(`NOTHING UNUSED OK (${keys.length} words, ${classes.length} classes, ${tables.length} table words, ${exported.length} exports)`);
