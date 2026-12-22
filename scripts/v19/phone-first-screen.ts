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
assert.ok(Number(/\.hero-headline \{ font-size: calc\((\d+)px/.exec(phone)?.[1]) <= 22);
// At 360 px a long "Sign in" (vi, de, es, fr, ja) pushed Settings up to 32 px off the screen.
assert.match(phone, /\.topbar-inner \.brand \{ flex: 0 999 auto; flex-wrap: wrap;[^}]*min-width: 24px;[^}]*clip-path/, "the site name gives way to the top bar's buttons");

// V_33: at 768 px the section tabs beside it pushed "Sign in" and Settings up to 150 px off the screen.
const wide = readFileSync("src/app/styles/3-reading-and-wide.css", "utf8");
const tablet = wide.slice(wide.indexOf("@media (min-width: 720px) and (max-width: 1023px)"));
assert.match(css, /@media \(max-width: 1023px\) \{\s*\.topbar-inner \.brand \{ flex: 0 999 auto/, "the site name gives way on tablets too");
assert.match(tablet, /^[^@]*@media[^@]*nav\.segmented \{ min-width: 0; overflow-x: auto;/, "and the tabs scroll before a button leaves the screen");

// A card title can hold a long button (de "Alle als gelesen markieren" made a 320 px page 340 px wide): it wraps.
assert.match(css, /\.card-title \{ display: flex; flex-wrap: wrap;/);
// A grid column is never wider than its box: `.calls` (290 px) pushed the loading page to 325 px on a 320 px phone.
assert.deepEqual(css.match(/repeat\(auto-fi(?:ll|t), minmax\(\d+px[^)]*\)/g) ?? [], [], "write minmax(min(Npx, 100%), 1fr)");

// Dec 22: an outlet called "bfsi.economictimes.indiatimes.com" made a 320 px page 352 px wide. Every list of feed text breaks long words.
const breaks = /([^{}]*)\{ overflow-wrap: anywhere; \}/.exec(css)?.[1] ?? "";
for (const c of [".story-title", ".story-sources", ".news", ".legal"]) assert.ok(breaks.includes(`${c},`) || breaks.trimEnd().endsWith(c), `${c} breaks long words`);

// Long sector names (es "Semiconductores", fr "Conso. discrétionnaire") made a 320 px page up to 377 px wide.
const tools = readFileSync("src/app/styles/2-tools.css", "utf8");
for (const [rule] of tools.matchAll(/\.heat \{[^}]*\}/g)) assert.match(rule, /minmax\(0, 1fr\)/, "heatmap columns may shrink below their longest word");

const src = readFileSync("src/components/sections/briefing.tsx", "utf8");
const actions = src.slice(src.indexOf('className="hero-actions"'));
const iconOnly = [...actions.matchAll(/<button[^>]*className=[^>]*pill-btn[\s\S]*?<\/button>/g)].map((m) => m[0]).filter((b) => b.includes("desktop-only"));
assert.equal(iconOnly.length, 3, "listen, share and history are icons on phones");
for (const b of iconOnly) assert.match(b, /aria-label=/);
console.log("PHONE FIRST SCREEN OK");
