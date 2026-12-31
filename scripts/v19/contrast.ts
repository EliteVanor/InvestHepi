/** V_43: every text color of the app on the darkest (or, at night, the lightest) thing it sits on: 4.5 to 1, and 7 to 1 with high contrast. */
import assert from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

type C = [number, number, number];
const dir = join(__dirname, "../../src/app/styles");
const css = readFileSync(join(dir, "1-core.css"), "utf8");
const block = (head: string): Record<string, string> => {
  const at = css.indexOf(head);
  assert.ok(at >= 0, `no block: ${head}`);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const light = block(":root {\n  /* Device");
const dark = { ...light, ...block(':root[data-theme="dark"] {') };
const themes: [string, Record<string, string>, number][] = [
  ["light", light, 4.5],
  ["dark", dark, 4.5],
  ["light, high contrast", { ...light, ...block(':root[data-contrast="more"] {') }, 7],
  ["dark, high contrast", { ...dark, ...block(':root[data-contrast="more"]:not([data-theme="light"]) {') }, 7],
];
// The system's dark theme and the chosen one are two copies of the same colors: they stay the same.
assert.deepEqual(block(':root:not([data-theme="light"]) {'), block(':root[data-theme="dark"] {'));
assert.deepEqual(block(':root[data-contrast="more"]:not([data-theme="light"]) {'), block(':root[data-contrast="more"][data-theme="dark"] {'));

const parse = (v: string): [C, number] => {
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [[0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as C, 1];
  const n = v.match(/^rgba?\(([^)]+)\)$/)?.[1].split(",").map(Number);
  assert.ok(n && n.length >= 3, `not a color: ${v}`);
  return [n.slice(0, 3) as C, n[3] ?? 1];
};
const over = (top: string, under: C): C => {
  const [c, a] = parse(top);
  return c.map((x, i) => x * a + under[i] * (1 - a)) as C;
};
const lum = (c: C) => {
  const [r, g, b] = c.map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: C, b: C) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
assert.equal(Math.round(ratio([0, 0, 0], [255, 255, 255])), 21);

for (const [name, t, want] of themes) {
  const bases = [t.bg, t.surface, t["surface-2"]].map((x) => parse(x)[0]);
  const fills = [...bases, ...bases.flatMap((b) => [over(t.fill, b), over(t["fill-2"], b)])];
  for (const k of ["label", "label-2", "label-3", "accent", "green", "red", "orange", "purple"]) {
    const on = t[`${k}-tint`] ? [...fills, ...bases.map((b) => over(t[`${k}-tint`], b))] : fills;
    const worst = Math.min(...on.map((b) => ratio(parse(t[k])[0], b)));
    assert.ok(worst >= want, `${name}: --${k} ${t[k]} has ${worst.toFixed(2)} to 1, not ${want}`);
  }
  const fill = ratio([255, 255, 255], parse(t["accent-fill"])[0]);
  assert.ok(fill >= want, `${name}: white on --accent-fill has ${fill.toFixed(2)} to 1`);
}
// White words never sit on the text color of a theme, whose night version is pale.
for (const f of readdirSync(dir)) {
  for (const line of readFileSync(join(dir, f), "utf8").split("\n")) {
    assert.ok(!(/color: ?#fff/.test(line) && /background: var\(--(accent|green|red|orange)\)/.test(line)), `${f}: white words on a text color: ${line.slice(0, 90)}`);
    const fixed = /color: ?#fff/.test(line) && line.match(/background: (#[0-9a-f]{6})\b/i);
    if (fixed) assert.ok(ratio([255, 255, 255], parse(fixed[1])[0]) >= 4.5, `${f}: white on ${fixed[1]}`);
  }
}
// The high contrast look belongs to its own switch: these rules never stand alone.
assert.match(css, /\n\[data-contrast="more"\] \.segmented button\[aria-pressed="true"\] \{ background: var\(--label\)/);
assert.equal((css.match(/\.segmented button\[aria-pressed="true"\] \{ background: var\(--label\)/g) ?? []).length, 1);
// The mails, on their white card and gray page and on the dark card of a mail app's dark theme.
const mail = readFileSync(join(__dirname, "../../src/lib/alerts.ts"), "utf8");
const tones = [...mail.match(/const TONE = \{([^}]+)\}/)![1].matchAll(/#[0-9a-f]{6}/g)].map((m) => m[0]);
assert.equal(tones.length, 3);
for (const [ink, on] of [...tones.map((x) => [x, "#ffffff"]), ["#6e6e73", "#f5f5f7"], ...[...mail.matchAll(/<a [^>]*[;"]color:(#[0-9a-f]{6})/g)].map((m) => [m[1], m[0].includes("background:#0071e3") ? "#0071e3" : "#ffffff"]), ...["up", "down", "neutral", "mu", "tx", "ln"].map((k) => [mail.match(new RegExp(`\\.${k}\\{color:(#[0-9a-f]{6})`))![1], "#1c1c1e"])]) {
  const got = ratio(parse(ink)[0], parse(on)[0]);
  assert.ok(got >= 4.5, `mail: ${ink} on ${on} is ${got.toFixed(2)} to 1`);
}
assert.doesNotMatch(mail, /color:#(86868b|8e8e93|a1a1a6)(?!!important)/, "mail: a gray that is too pale on white");
console.log("CONTRAST OK");
