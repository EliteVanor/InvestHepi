/**
 * V_43: the real pixels behind every word of the front page, in both themes and all sections.
 *   NODE_PATH=$(npm root -g) node scripts/stress/behind.cjs http://localhost:3112
 *   ... CONTRAST=more    high contrast: 7 to 1
 * scan.cjs reads colors from the styles and cannot judge a word over the moving color field or a glow. This one hides the words,
 * takes a photo and compares it with the words' own color. Up to 12% of the pixels may be worse: the dots, underlines and edges.
 */
const { chromium } = require("playwright");
const base = process.argv[2] ?? "http://localhost:3112";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) throw new Error("local builds only");
const more = process.env.CONTRAST === "more";
const wordsOnScreen = () => {
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = walk.nextNode()); ) {
    const s = t.data.trim();
    const e = t.parentElement;
    if (!s || !e || e.closest(".sr-only, script, style, svg, .skips, .ambient, [disabled]")) continue;
    const range = document.createRange();
    range.selectNodeContents(t);
    const q = range.getClientRects()[0];
    if (!q || q.width < 4 || q.height < 4 || q.top < 0 || q.bottom > innerHeight || q.left < 0 || q.right > innerWidth) continue;
    const top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    if (!top || !(e.contains(top) || top.contains(e))) continue;
    const c = getComputedStyle(e);
    if (c.visibility !== "hidden") out.push({ s: s.slice(0, 40), x: q.left, y: q.top, w: q.width, h: q.height, color: c.color, big: parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700), cls: String(e.className).slice(0, 40) || e.tagName.toLowerCase() });
  }
  return out;
};
const compare = async ({ png, list }) => {
  const img = new Image();
  img.src = "data:image/png;base64," + png;
  await img.decode();
  const c = document.createElement("canvas");
  [c.width, c.height] = [img.width, img.height];
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const lum = (...rgb) => rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  return list.map((t) => {
    const n = (t.color.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3);
    const own = lum(...(/^color\(srgb/.test(t.color) ? n.map((x) => x * 255) : n));
    const d = g.getImageData(t.x, t.y, Math.max(1, t.w), Math.max(1, t.h)).data;
    const all = [];
    for (let k = 0; k < d.length; k += 16) {
      const l = lum(d[k], d[k + 1], d[k + 2]);
      all.push((Math.max(own, l) + 0.05) / (Math.min(own, l) + 0.05));
    }
    all.sort((a, b) => a - b);
    return { ...t, ratio: all[Math.floor(all.length * 0.12)] };
  });
};
(async () => {
  const b = await chromium.launch();
  const bad = new Map();
  let n = 0;
  for (const dark of [false, true])
    for (const width of [390, 1280])
      for (const tab of ["world", "us", "vn"]) {
        const c = await b.newContext({ viewport: { width, height: 1800 }, colorScheme: dark ? "dark" : "light", locale: "en-US", reducedMotion: "reduce" });
        await c.route((u) => u.origin !== new URL(base).origin && /^https?:$/.test(u.protocol), (r) => r.abort());
        await c.addInitScript(({ tab, more }) => { localStorage.setItem("ih-lang", '"en"'); localStorage.setItem("ih-tab", tab); if (more) localStorage.setItem("ih-contrast", '"more"'); }, { tab, more });
        const p = await c.newPage();
        await p.goto(base);
        await p.waitForTimeout(3500);
        const list = await p.evaluate(wordsOnScreen);
        await p.addStyleTag({ content: "*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } svg { visibility: hidden !important; }" });
        await p.waitForTimeout(400);
        for (const t of await p.evaluate(compare, { png: (await p.screenshot()).toString("base64"), list })) {
          n++;
          if (t.ratio < (more ? (t.big ? 4.5 : 7) : t.big ? 3 : 4.5)) {
            const k = `${t.cls} ${dark ? "dark" : "light"}`;
            if (!bad.has(k)) bad.set(k, `${t.ratio.toFixed(2)} to 1: "${t.s}" ${t.color}, ${tab} ${width}`);
          }
        }
        await c.close();
      }
  for (const [k, v] of bad) console.log(`BAD ${k}: ${v}`);
  console.log(`${n} texts, ${bad.size} kinds too pale`);
  await b.close();
  process.exit(bad.size || n < 500 ? 1 : 0);
})();
