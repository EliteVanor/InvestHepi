/**
 * V_43: the automated accessibility scan (axe-core, WCAG 2.2 A and AA) of every page, every tab and every box that opens.
 *   NODE_PATH=$(npm root -g) node scripts/stress/scan.cjs http://localhost:3112 [page]
 *   ... CONTRAST=more    the high contrast choice: text at 7 to 1
 * Fails on every "serious" or "critical" finding; the others are printed. A scan finds about a third of the problems: see also keyboard.cjs and tree.cjs.
 */
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const base = process.argv[2] ?? "http://localhost:3112";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) throw new Error("local builds only");
const only = process.argv[3];
const more = process.env.CONTRAST === "more";
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const TABS = ["interests", "world", "us", "vn", "predictions"];
const PAGES = [...TABS.map((t) => `/#${t}`), "/start", "/safe", "/how", "/learn", "/learn/etf", "/long", "/long?with=gold", "/today", "/week", "/corrections", "/outlets", "/outlets?o=Reuters", "/search", "/search#q=oil", `/day/${new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10)}`, "/stock/PNJ.VN", "/stock/NVDA?with=AAPL", "/day/vn", "/tell/vn/pnj", "/tell/world/today?to=class", "/s/vn/none", "/s/world/oil", "/s/world/oil-d", "/install", "/about", "/privacy", "/terms", "/no-such-page"].filter((p) => !only || p === only);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
/** Boxes on the front page: a name, and the key or the button that opens it. */
const BOXES = [["settings", "Settings"], ["tell", "Share this story"], ["search", "Search"], ["track", "t"], ["palette", "Control+k"], ["ask", "a"], ["catchup", "c"], ["shortcuts", "?"]];

(async () => {
  await require("../walks/seeded.cjs").seeded(base);
  const b = await chromium.launch();
  const found = new Map();
  let views = 0;
  const scan = async (p, where) => {
    await p.evaluate(AXE);
    const r = await p.evaluate(
      async ({ TAGS, more }) => {
        const res = await window.axe.run(document, { runOnly: { type: "tag", values: TAGS }, rules: more ? { "color-contrast-enhanced": { enabled: true } } : {}, resultTypes: ["violations"] });
        return res.violations.flatMap((v) => v.nodes.map((n) => ({ id: v.id, impact: v.impact, at: n.target.join(" ").slice(0, 90), html: n.html.replace(/\s+/g, " ").slice(0, 110), why: (n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? v.help).slice(0, 170) })));
      },
      { TAGS, more },
    );
    r.push(
      ...(await p.evaluate(() => {
        const out = [];
        const say = (id, e, why) => out.push({ id, impact: "serious", html: e.outerHTML.replace(/\s+/g, " ").slice(0, 110), why });
        const seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== "hidden"; };
        // A move is never told by its color alone: a sign, an arrow or a word stands beside it.
        for (const e of document.querySelectorAll(".up, .down")) {
          const w = (e.textContent ?? "").trim();
          if (w && seen(e) && !(e instanceof SVGElement) && /^[\d.,%\s]+$/.test(w)) say("color-alone", e, `only its color says which way: "${w}"`);
        }
        // Touch: the main buttons take a finger. A round button brings its room with it (::after).
        if (matchMedia("(pointer: coarse)").matches)
          for (const e of document.querySelectorAll(".icon-btn, .pill-btn, .btn-primary, .btn-plain, .segmented button, .filter, .tabbar button, .ask-fab, .story-toggle, .composer button")) {
            if (!seen(e) || e.disabled) continue;
            const b = e.getBoundingClientRect();
            const more = getComputedStyle(e, "::after");
            const h = Math.max(b.height, more.content !== "none" && more.position === "absolute" ? parseFloat(more.height) || 0 : 0);
            if (h < 43.5) say("finger", e, `${Math.round(b.width)} by ${Math.round(h)} px`);
          }
        return out;
      })),
    );
    views++;
    for (const x of r) {
      const k = `${x.impact} ${x.id} | ${x.html.replace(/data-kb="\d+" ?/, "")}`;
      if (!found.has(k)) found.set(k, { ...x, where: new Set() });
      found.get(k).where.add(where);
    }
  };
  await Promise.all(
    [false, true].flatMap((dark) => [390, 1280].map((width) => ({ dark, width }))).map(async ({ dark, width }) => {
      const c = await b.newContext({ viewport: { width, height: 844 }, colorScheme: dark ? "dark" : "light", locale: "en-US", reducedMotion: "reduce", hasTouch: width < 720, isMobile: width < 720 });
      await c.route((u) => u.origin !== new URL(base).origin && /^https?:$/.test(u.protocol), (r) => r.abort());
      for (const path of PAGES) {
        const [, tab] = path.split("#");
        const p = await c.newPage();
        await p.addInitScript(({ tab, more }) => { localStorage.setItem("ih-lang", '"en"'); if (tab) localStorage.setItem("ih-tab", tab); if (more) localStorage.setItem("ih-contrast", '"more"'); }, { tab, more });
        const name = `${path} ${width} ${dark ? "dark" : "light"}`;
        await p.goto(base + path.split("#")[0]);
        await p.waitForTimeout(3500);
        // What is folded away is read too.
        await p.evaluate(() => document.querySelectorAll("details:not([open])").forEach((d) => (d.open = true)));
        await p.waitForTimeout(300);
        await scan(p, name);
        if (tab === "world" || tab === "vn")
          for (const [box, opener] of BOXES) {
            await p.keyboard.press("Escape");
            await p.waitForTimeout(300);
            if (opener.length === 1 || opener.includes("+")) await p.keyboard.press(opener);
            else await p.getByRole("button", { name: opener, exact: true }).first().click({ timeout: 3000 }).catch(() => {});
            await p.waitForTimeout(900);
            if (!(await p.locator('[role="dialog"]').count())) {
              if (dark === false && width === 1280) console.log(`  ${box} did not open on ${name}`);
              continue;
            }
            await scan(p, `${name} ${box}`);
          }
        await p.close();
      }
      await c.close();
    }),
  );
  const list = [...found.values()].sort((a, b) => ["critical", "serious", "moderate", "minor"].indexOf(a.impact) - ["critical", "serious", "moderate", "minor"].indexOf(b.impact) || a.id.localeCompare(b.id));
  for (const x of list) console.log(`${/critical|serious/.test(x.impact) ? "BAD " : "    "}${x.impact} ${x.id} ×${x.where.size}\n       ${x.html}\n       ${x.why}\n       ${[...x.where].slice(0, 3).join(", ")}`);
  const bad = list.filter((x) => /critical|serious/.test(x.impact)).length;
  console.log(`${views} views, ${bad} serious, ${list.length - bad} other`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
