// V_30: the page head never runs past a phone screen.
// Production Dec 21 2026: on a 390 px phone the Vietnam tab was 426 px wide, because
// the Subscribe button and a long market pill ("HOSE · Market open · Lunch break in 1h...")
// sat on one row that could not wrap. Every flex row in the page head must wrap.
import assert from "node:assert";
import { readFileSync } from "node:fs";

const parts = [...readFileSync("src/app/layout.tsx", "utf8").matchAll(/^import "\.\/(styles\/[\w-]+\.css)";$/gm)].map((m) => m[1]);
assert.ok(parts.length >= 4, "layout.tsx imports the stylesheet parts");
const css = parts.map((f) => readFileSync(`src/app/${f}`, "utf8")).join("\n");
const rules = (sel: string) => [...css.matchAll(new RegExp(`(^|\\n)${sel.replace(/[.-]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "g"))].map((m) => m[2]);

// Every rule for a class whose name starts with page-head and that makes a flex row.
const heads = [...new Set([...css.matchAll(/(^|\n)(\.page-head[\w-]*)\s*\{/g)].map((m) => m[2]))];
assert.ok(heads.includes(".page-head-side"), "the page head's side row exists");
for (const sel of heads) {
  const body = rules(sel).join(";");
  if (!/display:\s*flex/.test(body)) continue;
  assert.match(body, /flex-wrap:\s*wrap/, `${sel} must wrap on a narrow screen`);
}
const side = rules(".page-head-side").join(";");
assert.match(side, /min-width:\s*0/, ".page-head-side may shrink");
assert.match(side, /max-width:\s*100%/, ".page-head-side stays inside the page");

console.log("PAGE HEAD WRAP OK");
