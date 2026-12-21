/**
 * V_31: phones. The big picture is compact so the first story shows above the tab bar, Subscribe sits
 * beside the title, and the icon-only buttons in the big picture still have names.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync("src/app/styles/1-core.css", "utf8");
const phone = css.slice(css.indexOf(".tabbar { display: none; }"), css.indexOf("@media (min-width: 720px) { .mobile-only"));
assert.match(phone, /\.page-head-side \{ display: contents; \}/);
assert.match(phone, /\.page-title \{ flex: 1 1 50%; \}/);
assert.ok(Number(/\.hero-headline \{ font-size: (\d+)px/.exec(phone)?.[1]) <= 22);
assert.match(phone, /@media \(max-width: 359px\) \{[^@]*\.brand \{ font-size: 0/, "the top bar fits 320 px with the sign-in button");

// Long sector names (es "Semiconductores", fr "Conso. discrétionnaire") made a 320 px page up to 377 px wide.
const tools = readFileSync("src/app/styles/2-tools.css", "utf8");
for (const [rule] of tools.matchAll(/\.heat \{[^}]*\}/g)) assert.match(rule, /minmax\(0, 1fr\)/, "heatmap columns may shrink below their longest word");

const src = readFileSync("src/components/sections/briefing.tsx", "utf8");
const actions = src.slice(src.indexOf('className="hero-actions"'));
const iconOnly = [...actions.matchAll(/<button[^>]*className=[^>]*pill-btn[\s\S]*?<\/button>/g)].map((m) => m[0]).filter((b) => b.includes("desktop-only"));
assert.equal(iconOnly.length, 3, "listen, share and history are icons on phones");
for (const b of iconOnly) assert.match(b, /aria-label=/);
console.log("PHONE FIRST SCREEN OK");
