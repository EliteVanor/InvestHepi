/** V_43: what a keyboard or screen reader user must never lose again. The behavior itself is walked in scripts/walks/v43-*.cjs and scripts/stress/*.cjs. */
import assert from "node:assert";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { newsLang } from "../../src/lib/news-lang";

const root = join(__dirname, "../../src/components");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
const src = new Map(files(root).map((f) => [f.slice(root.length + 1), readFileSync(f, "utf8")]));
const of = (f: string) => src.get(f) ?? assert.fail(`${f} is gone`);

// A box takes the focus once. An effect that takes the focus and hangs on onClose took it again at every refresh of the page behind it.
for (const [f, s] of src)
  for (const m of s.matchAll(/useEffect\(\(\) => \{\n([\s\S]*?)\n  \}, \[([^\]]*)\]\);/g))
    assert.ok(!(/\.focus\(/.test(m[1]) && /\bon[A-Z]/.test(m[2])), `${f}: an effect that moves the focus runs again whenever [${m[2]}] changes`);
assert.match(of("primitives.tsx"), /ref\.current\?\.focus\(\);[\s\S]*?close\.current\(\);[\s\S]*?\n  \}, \[\]\);/, "the sheet: focus once, close with the newest onClose");

// A slow answer to an older question never stands under a newer one: one search for all boxes, and the chart asks what is wanted now.
assert.deepEqual([...src].filter(([, s]) => s.includes("/api/search")).map(([f]) => f), ["use-search.ts"], "one search");
assert.match(of("LiveChart.tsx"), /if \(wanted\.current !== mine\) return/);
assert.match(of("LiveChart.tsx"), /const data = got\?\.to === asks \? got\.d : null;/, "a reply is drawn only under the choice it answers");
assert.match(of("track.tsx"), /live && setS\(d\)/);

// Prices change every few seconds: nothing that shows them may be a live region. The market's phase may.
for (const f of ["live.tsx", "primitives.tsx", "LiveChart.tsx", "small-chart.tsx", "home-block.tsx", "day-card.tsx"]) if (src.has(f)) assert.doesNotMatch(of(f), /aria-live|role="(status|alert|log)"/, `${f} would read prices out again and again`);
assert.deepEqual(["strip.tsx", "status-pill.tsx"].map((f) => (of(`sections/${f}`).match(/aria-live|role="(status|alert|log)"/g) ?? []).length), [0, 1], "the pill announces the market's phase, the strip nothing");

// One-key shortcuts can be switched off (WCAG 2.1.4); Escape and the command box still work then.
const keys = of("shell/hooks.ts");
const off = keys.indexOf("if (!oneKeys()");
assert.ok(off > keys.indexOf("a.palette()") && off < keys.indexOf('k === "r"'), "the switch stands before the single keys and after the command box");
assert.match(of("sheets/settings.tsx"), /setOneKeys\(/);
// The reader's contrast is there before the first paint, like the theme.
assert.match(readFileSync(join(root, "../lib/head-script.ts"), "utf8"), /ih-contrast/);

// Next builds a "not found" page in the browser, where the head script does not run: LookAgain runs it, so the page is not bright and small for a reader who chose otherwise.
const layout = readFileSync(join(root, "../app/layout.tsx"), "utf8");
assert.match(layout, /<script id="look"/);
assert.match(readFileSync(join(root, "../lib/head-script.ts"), "utf8"), /window\.ihLook=1/);
assert.match(layout, /\$\{lookScript\}/);
assert.match(layout, /<LookAgain \/>/);

// A row of choices is not a set of tabs: tabs promise arrow keys and a panel.
for (const [f, s] of src) if (/role="tab"/.test(s)) assert.match(s, /ArrowRight/, `${f}: role="tab" without arrow keys`);
// A name says what it acts on: a list of 60 buttons called "Save", or two called "Close", tells a listener nothing.
for (const f of ["sections/headlines.tsx", "new-here.tsx", "reading-picker.tsx"]) assert.doesNotMatch(of(f), /aria-label=\{t\("(set\.close|news\.(save|explain))"\)\}/, `${f}: a name without its subject`);
// Headlines are said with the voice of their own language.
assert.deepEqual(["VN-Index giảm phiên thứ ba", "Oil jumps after OPEC+ cut", "Der Ölpreis springt"].map((title, i) => newsLang({ title, titleOrig: i === 2 ? "Oil jumps" : undefined })), ["vi", "en", undefined]);
for (const f of ["sections/headlines.tsx", "shell/sidebar.tsx", "sheets/ticker.tsx", "stories.tsx"]) assert.match(of(f), /lang=\{newsLang\(n\)\}/, `${f}: headlines without their language`);
// Zoom stays possible.
assert.doesNotMatch(readFileSync(join(root, "../app/layout.tsx"), "utf8"), /maximumScale|userScalable/);
console.log("ALL ACCESS OK");
