/**
 * Walks: what each reader of docs/research/readers-products-apis.md comes to do, done by hand in a real browser.
 * Each round adds the walks of its readers. Not part of `npm test`: they need a running build with story cards.
 *
 *   STORE_DIR=/tmp/walk npx next start -p 3111      (open it once, so the store has a digest per section)
 *   node scripts/walks/seed.mjs /tmp/walk           (made-up story cards)
 *   node scripts/walks/run.cjs http://localhost:3111 [name or round, "v40" ...]
 *
 * A walk is `{ who, does, lang, width, size?, dark?, tab?, zone?, steps(page, tools) }` in walks/<round>.cjs. A step that fails
 * throws; the runner then names the walk and saves a picture next to the others (WALK_SHOTS, default: no pictures).
 */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { seeded } = require("./seeded.cjs");

const [base = "http://localhost:3111", ...only] = process.argv.slice(2);
const shots = process.env.WALK_SHOTS;
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]?/.test(base)) throw new Error("Walks click and type: run them on your own machine, never on the live site.");
/** Every key of the English words: one of them on screen means that a page forgot to load its words (V_39). */
const KEYS = new Set(["en", "en-more"].flatMap((f) => [...fs.readFileSync(path.join(__dirname, `../../src/lib/i18n/${f}.ts`), "utf8").matchAll(/^\s*"([a-z]\w*\.[\w.]+)":/gm)].map((m) => m[1])));
const walks = fs
  .readdirSync(__dirname)
  .filter((f) => /^v\d+.*\.cjs$/i.test(f))
  .flatMap((f) => require(path.join(__dirname, f)).map((w) => ({ ...w, round: f.split("-")[0] })))
  .filter((w) => !only.length || only.includes(w.who.toLowerCase()) || only.includes(w.round));

for (const w of walks) if (w.size && !["large", "largest"].includes(w.size)) throw new Error(`${w.who}: the app has no text size "${w.size}"`);

(async () => {
  if (process.env.WALK_PRETEND !== "1") await seeded(base); // the briefings of a pretend server are written during the walk
  const browser = await chromium.launch();
  let failed = 0;
  let skipped = 0;
  // `needs`: what only some servers have. "pretend": started with pretend.cjs, which only the person who started it knows (WALK_PRETEND=1).
  const has = { pretend: process.env.WALK_PRETEND === "1" };
  for (const w of walks) {
    if (w.needs && !has[w.needs]) {
      skipped++;
      console.log(`  skip ${w.who}: ${w.does} (this server has no ${w.needs})`);
      continue;
    }
    const context = await browser.newContext({ viewport: { width: w.width, height: w.height ?? 780 }, hasTouch: w.width < 720, colorScheme: w.dark ? "dark" : "light", locale: w.lang, ...(w.zone ? { timezoneId: w.zone } : {}) });
    await context.addInitScript((o) => {
      if (localStorage.getItem("ih-lang")) return;
      localStorage.setItem("ih-lang", JSON.stringify(o.lang));
      if (o.tab) localStorage.setItem("ih-tab", o.tab);
      if (o.size) localStorage.setItem("ih-size", JSON.stringify(o.size));
    }, w);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const shot = async (name) => shots && (await page.screenshot({ path: path.join(shots, `${w.who.toLowerCase()}-${name}.png`) }));
    /** Nothing past the edge of the screen. */
    const fits = async () => {
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(wide <= 0, `the page is ${wide} px wider than the screen`);
    };
    // Until the worker holds this page. Asked again by hand: waitForFunction takes an unfinished promise for a yes.
    const kept = async () => {
      const held = () => page.evaluate(async () => !!navigator.serviceWorker.controller && (await (await caches.open("ih-read-1")).keys()).some((k) => new URL(k.url).pathname === location.pathname));
      for (let i = 0; i < 80; i++) if (await held()) return;
        else await page.waitForTimeout(250);
      assert.fail("the page was never kept for offline");
    };
    try {
      await w.steps(page, { base, context, shot, fits, kept, assert });
      assert.deepEqual(errors, [], "no script errors");
      // An icon without a size grows as wide as its box (V_44: an arrow of 148 px on the front page since V_38).
      const huge = await page.evaluate(() => [...document.querySelectorAll('svg[viewBox="0 0 24 24"]')].filter((s) => s.getBoundingClientRect().width > 64).map((s) => s.parentElement.outerHTML.slice(0, 120)));
      assert.deepEqual(huge, [], "no icon without a size");
      const raw = (await page.locator("body").innerText()).match(/[a-z]\w*\.[\w.]+/g) ?? [];
      assert.deepEqual(raw.filter((k) => KEYS.has(k)), [], "no word keys on screen");
      console.log(`  ok   ${w.who}: ${w.does}`);
    } catch (e) {
      failed++;
      await shot("failed").catch(() => {});
      console.log(`  FAIL ${w.who}: ${w.does}\n       ${String(e.message).split("\n").slice(0, 4).join("\n       ")}`);
    }
    await context.close();
  }
  await browser.close();
  console.log(failed ? `${failed} of ${walks.length} walks failed` : `All ${walks.length - skipped} walks done${skipped ? `, ${skipped} skipped` : ""}`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
