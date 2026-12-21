/**
 * V_31: phones. The big picture is compact so the first story shows above the tab bar, Subscribe sits
 * beside the title, and the icon-only buttons in the big picture still have names.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync("src/app/styles/1-core.css", "utf8");
const phone = css.slice(css.indexOf(".tabbar { display: none; }"), css.indexOf("@media (min-width: 720px) { .mobile-only"));
assert.match(phone, /\.page-head-side \{ display: contents; \}/);
assert.match(phone, /\.status-pill \{ max-width: 100%; white-space: normal; \}/, "the long market line may wrap, never run past the screen");
assert.match(phone, /\.page-title \{ flex: 1 1 50%; \}/);
assert.ok(Number(/\.hero-headline \{ font-size: (\d+)px/.exec(phone)?.[1]) <= 22);
// At 360 px a long "Sign in" (vi, de, es, fr, ja) pushed Settings up to 32 px off the screen.
assert.match(phone, /\.topbar-inner \.brand \{ flex: 0 1 auto; flex-wrap: wrap;[^}]*min-width: 24px;[^}]*clip-path/, "the site name gives way to the top bar's buttons");

// Long sector names (es "Semiconductores", fr "Conso. discrétionnaire") made a 320 px page up to 377 px wide.
const tools = readFileSync("src/app/styles/2-tools.css", "utf8");
for (const [rule] of tools.matchAll(/\.heat \{[^}]*\}/g)) assert.match(rule, /minmax\(0, 1fr\)/, "heatmap columns may shrink below their longest word");

const src = readFileSync("src/components/sections/briefing.tsx", "utf8");
const actions = src.slice(src.indexOf('className="hero-actions"'));
const iconOnly = [...actions.matchAll(/<button[^>]*className=[^>]*pill-btn[\s\S]*?<\/button>/g)].map((m) => m[0]).filter((b) => b.includes("desktop-only"));
assert.equal(iconOnly.length, 3, "listen, share and history are icons on phones");
for (const b of iconOnly) assert.match(b, /aria-label=/);
console.log("PHONE FIRST SCREEN OK");
