/**
 * V_41: the whole app with the keyboard only.
 *   NODE_PATH=$(npm root -g) node scripts/stress/keyboard.cjs http://localhost:3112
 * Every stop must be on the screen, have a name and show that it has the focus. Every box that opens takes the focus, keeps it, closes with
 * Escape and gives the focus back to what opened it.
 */
const { chromium } = require("playwright");
const base = process.argv[2] ?? "http://localhost:3112";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) throw new Error("local builds only");
const only = process.argv[3];
const PAGES = ["/", "/start", "/safe", "/how", "/learn", "/learn/etf", "/long", "/today", "/week", "/corrections", "/outlets", "/outlets?o=Reuters", "/search", "/search#q=oil", `/day/${new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10)}`, "/stock/PNJ.VN", "/stock/NVDA?with=AAPL", "/day/vn", "/tell/vn/pnj", "/tell/world/today?to=class", "/s/world/oil", "/s/world/oil-d", "/install", "/about", "/privacy", "/terms"].filter((p) => !only || p === only);
const here = () => {
  let e = document.activeElement;
  if (!e || e === document.body) return null;
  const r = e.getClientRects()[0] ?? e.getBoundingClientRect(); // a link over two lines: its first line
  const s = getComputedStyle(e);
  const label = e.labels?.[0]?.innerText || e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") ?? "").split(" ").map((i) => document.getElementById(i)?.innerText ?? "").join(" ") || e.innerText || e.title || e.placeholder || e.querySelector("img")?.alt || "";
  // A label can carry the ring for its hidden box.
  const ring = (x) => x && (() => { const c = getComputedStyle(x); return (c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== "none"; })();
  const mid = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + Math.min(r.height / 2, 20))));
  if (!e.dataset.kb) e.dataset.kb = String((window.__kb = (window.__kb ?? 0) + 1));
  return {
    id: e.dataset.kb,
    what: `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(" ")[0]} "${label.trim().replace(/\s+/g, " ").slice(0, 40)}"`,
    named: !!label.trim(),
    ring: ring(e) || ring(e.closest("label")) || ring(e.parentElement) || (e.type === "radio" || e.type === "checkbox" ? ring(e.nextElementSibling) : false),
    on: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (r.width > 1 || !!e.closest("label")),
    covered: mid && !(e.contains(mid) || mid.contains(e) || e.closest("label")?.contains(mid)) ? `${mid.tagName.toLowerCase()}.${String(mid.className?.baseVal ?? mid.className).split(" ")[0]}` : "",
    dialog: !!e.closest('[role="dialog"], dialog'),
    pressed: s.cursor,
  };
};
(async () => {
  await require("../walks/seeded.cjs").seeded(base);
  const b = await chromium.launch();
  const found = new Map();
  const say = (page, what) => found.set(`${page} ${what}`, (found.get(`${page} ${what}`) ?? 0) + 1);
  for (const width of [390, 1280]) {
    const c = await b.newContext({ viewport: { width, height: 800 }, locale: "en-US", reducedMotion: "reduce" });
    // The sign-in button leads to Google: nothing here leaves the local build.
    await c.route((u) => u.origin !== new URL(base).origin && /^https?:$/.test(u.protocol), (r) => r.abort());
    for (const path of PAGES) {
      const p = await c.newPage();
      await p.goto(base + path);
      await p.waitForTimeout(3500);
      const seen = new Set();
      let n = 0;
      for (; n < 500; n++) {
        await p.keyboard.press("Tab");
        const at = await p.evaluate(here);
        if (!at) break; // out of the page: no trap
        if (seen.has(at.id)) {
          if (seen.size < 3 || at.dialog) say(path, `${width} a trap at ${at.what}`);
          break;
        }
        seen.add(at.id);
        if (!at.named) say(path, `${width} no name: ${at.what}`);
        if (!at.ring) say(path, `${width} no ring: ${at.what}`);
        if (!at.on) say(path, `${width} off the screen: ${at.what}`);
        else if (at.covered) say(path, `${width} under ${at.covered}: ${at.what}`);
      }
      if (n >= 500) say(path, `${width} more than 500 stops`);
      // And back up: nothing lands under the top bar.
      for (let k = 0; k < Math.min(seen.size, 120); k++) {
        await p.keyboard.press("Shift+Tab");
        const at = await p.evaluate(here);
        if (at?.on && at.covered) say(path, `${width} going back, under ${at.covered}: ${at.what}`);
      }
      console.log(`${path} ${width}: ${seen.size} stops`);
      if (path === "/") {
        // Every button that says it opens a box, once by kind.
        const mark = () => {
          const by = new Map();
          document.querySelectorAll("button, [role=button]").forEach((e, i) => {
            const r = e.getBoundingClientRect();
            if (!r.width || e.disabled) return;
            e.dataset.k = String(i);
            const k = String(e.className).split(" ").slice(0, 2).join(".") || e.getAttribute("aria-label") || "button";
            if (!by.has(k)) by.set(k, i);
          });
          return [...by];
        };
        const kinds = await p.evaluate(mark);
        const url = p.url();
        for (const [kind, i] of kinds) {
          const el = p.locator(`[data-k="${i}"]`);
          if (!(await el.count())) continue;
          await el.focus().catch(() => {});
          if ((await p.evaluate(() => document.activeElement?.dataset.k)) !== String(i)) continue;
          await p.keyboard.press("Enter");
          await p.waitForTimeout(500);
          // A button that leads to another page, or loads this one again: back to the start, and on with the next.
          const left = p.url() !== url || !(await p.evaluate((k) => !!document.querySelector(`[data-k="${k}"]`), i).catch(() => false));
          if (left) {
            await p.waitForTimeout(500);
            await p.goto(url).catch(() => p.goto(url));
            await p.waitForTimeout(3000);
            await p.evaluate(mark);
            continue;
          }
          const open = await p.evaluate(() => [...document.querySelectorAll('[role="dialog"], dialog[open]')].filter((d) => d.getBoundingClientRect().width > 0).length);
          if (!open) continue;
          const inside = await p.evaluate(() => !!document.activeElement?.closest('[role="dialog"], dialog'));
          if (!inside) say(path, `${width} ${kind} opens a box without the focus in it`);
          let out = false;
          for (let k = 0; k < 40 && !out; k++) {
            await p.keyboard.press("Tab");
            const at = await p.evaluate(here);
            if (at && !at.dialog) out = true;
            if (at?.dialog && !at.named) say(path, `${width} no name in ${kind}: ${at.what}`);
            if (at?.dialog && !at.ring) say(path, `${width} no ring in ${kind}: ${at.what}`);
          }
          if (out) say(path, `${width} the focus leaves the box of ${kind}`);
          for (let k = 0; k < 3; k++) {
            await p.keyboard.press("Escape");
            await p.waitForTimeout(350);
            if (!(await p.evaluate(() => [...document.querySelectorAll('[role="dialog"], dialog[open]')].some((d) => d.getBoundingClientRect().width > 0)))) break;
            if (k === 2) say(path, `${width} Escape does not close the box of ${kind}`);
          }
          const back = await p.evaluate(() => document.activeElement?.dataset.k ?? document.activeElement?.tagName);
          if (back !== String(i)) say(path, `${width} after ${kind} (${await el.evaluate((e) => (e.getAttribute("aria-label") || e.innerText).slice(0, 30)).catch(() => "gone")}) the focus is on ${back}`);
        }
        console.log(`  ${kinds.length} kinds of buttons pressed`);
        // V_43: the two skip links, and single keys that can be switched off while the command box and Escape still work.
        await p.goto(base);
        await p.waitForTimeout(3000);
        for (const [stop, id] of [[1, "main"], [2, "stories-h"]]) {
          await p.evaluate(() => (document.activeElement?.blur(), window.scrollTo(0, 0)));
          await p.reload();
          await p.waitForTimeout(2500);
          for (let k = 0; k < stop; k++) await p.keyboard.press("Tab");
          await p.keyboard.press("Enter");
          const at = await p.evaluate(() => document.activeElement?.id);
          if (at !== id && (await p.locator(`#${id}`).count())) say(path, `${width} skip link ${stop} leads to "${at}", not ${id}`);
        }
        const opens = async (key) => {
          await p.keyboard.press(key);
          await p.waitForTimeout(500);
          const n = await p.locator('[role="dialog"]').count();
          await p.keyboard.press("Escape");
          await p.waitForTimeout(300);
          if (await p.locator('[role="dialog"]').count()) say(path, `${width} Escape leaves the box of ${key} open`);
          return n > 0;
        };
        if (!(await opens("t"))) say(path, `${width} t opens nothing`);
        await p.evaluate(() => localStorage.setItem("ih-keys", '"off"'));
        if (await opens("t")) say(path, `${width} t works although single keys are off`);
        if (!(await opens("Control+k"))) say(path, `${width} the command box needs single keys`);
        await p.evaluate(() => localStorage.removeItem("ih-keys"));
      }
      await p.close();
    }
    await c.close();
  }
  console.log(`${found.size} findings`);
  for (const [k, n] of found) console.log("  BAD", n, k);
  await b.close();
  process.exit(found.size ? 1 : 0);
})();
