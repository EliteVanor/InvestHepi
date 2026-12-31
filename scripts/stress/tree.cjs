/**
 * V_43: what a screen reader is told, for the five main flows, to be read by a person.
 *   NODE_PATH=$(npm root -g) node scripts/stress/tree.cjs http://localhost:3112 [folder] [lang]
 * Writes one text file per flow (into a new temporary folder when none is given, named in the first line): every heading, control, name and state in reading order. It judges nothing: scan.cjs does that.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const [base = "http://localhost:3112", out = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "tree-")), lang = "en"] = process.argv.slice(2);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) throw new Error("local builds only");
console.log(`folder: ${out}`);
const tree = (l) => l.ariaSnapshot();
const FLOWS = {
  "1-front": async (p) => (await p.goto(base), await p.locator("#stories-h").waitFor({ timeout: 30000 }), await p.waitForTimeout(3000), await tree(p.locator("body"))),
  "2-story-open": async (p) => {
    await p.goto(base);
    const s = p.locator(".story").first();
    await s.waitFor({ timeout: 30000 });
    await s.locator("button[aria-expanded]").first().click();
    await p.waitForTimeout(500);
    return tree(s);
  },
  "3-chart": async (p) => {
    await p.goto(base);
    await p.locator(".qcard").first().click();
    await p.locator(".cw-row").waitFor({ timeout: 30000 });
    await p.locator(".cw-row button").first().click();
    return tree(p.getByRole("dialog"));
  },
  "4-search": async (p) => {
    await p.goto(base);
    await p.waitForTimeout(2500);
    await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.getClientRects().length && x.title && x.title === x.getAttribute("aria-label") && x.closest(".topbar, header"))?.click());
    await p.locator(".ss-field input").fill("nvidia");
    await p.locator(".ss-row").first().waitFor({ timeout: 15000 });
    await p.waitForTimeout(1200);
    return tree(p.getByRole("dialog"));
  },
  "5-company": async (p) => (await p.goto(`${base}/stock/PNJ.VN?lang=${lang}`), await p.locator(".cw-row").first().waitFor({ timeout: 30000 }), await p.waitForTimeout(2500), await tree(p.locator("body"))),
};
(async () => {
  const b = await chromium.launch();
  for (const [name, flow] of Object.entries(FLOWS)) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: lang, reducedMotion: "reduce" });
    await c.addInitScript((l) => { localStorage.setItem("ih-lang", JSON.stringify(l)); localStorage.setItem("ih-tab", "us"); }, lang);
    const p = await c.newPage();
    try {
      const text = await flow(p);
      fs.writeFileSync(path.join(out, `tree-${name}.txt`), text);
      console.log(`${name}: ${text.split("\n").length} lines`);
    } catch (e) {
      console.log(`${name}: ${e.message.split("\n")[0]}`);
      process.exitCode = 1;
    }
    await c.close();
  }
  await b.close();
})();
