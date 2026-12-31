/** V_58: work that a slow phone did for nothing, counted and not timed, so a busy machine cannot change the answer. */
const counted = (page) =>
  page.addInitScript(() => {
    window.__made = 0;
    for (const k of ["DateTimeFormat", "NumberFormat", "RelativeTimeFormat", "ListFormat", "DisplayNames"]) Intl[k] = new Proxy(Intl[k], { construct: (T, a) => (window.__made++, new T(...a)) });
    window.__moved = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && window.__moved.push(e.value))).observe({ type: "layout-shift", buffered: true });
  });
const made = (page) => page.evaluate(() => window.__made);

module.exports = [
  {
    who: "Linh",
    does: "reads the front page on an old phone, which makes each writer of dates and numbers once and says when the next update comes",
    lang: "en",
    width: 390,
    tab: "world",
    async steps(page, { base, fits, assert }) {
      await counted(page);
      await page.goto(`${base}/`);
      await page.getByText(/Next update about \d/).waitFor();
      await page.locator(".preds").first().waitFor({ state: "attached" });
      await page.waitForTimeout(3000);
      const n = await made(page);
      assert.ok(n > 5, `the count works (${n})`);
      assert.ok(n < 90, `${n} writers made for one front page`);
      await fits();
    },
  },
  {
    who: "Linh",
    does: "moves a finger over the price chart of a company, and the page does not write the whole chart out again at each step",
    lang: "en",
    width: 390,
    async steps(page, { base, assert }) {
      await counted(page);
      await page.goto(`${base}/stock/NVDA?lang=en`);
      const box = page.locator(".chart canvas").first();
      await box.waitFor();
      await page.locator('.chart [role="img"][aria-label*="highest" i], .chart[aria-label*="highest" i], [aria-label*="highest" i]').first().waitFor();
      await page.waitForTimeout(1500);
      const before = await made(page);
      assert.ok(before > 5, `the count works (${before})`);
      await box.scrollIntoViewIfNeeded();
      const b = await box.boundingBox();
      const when = page.locator(".chart-when").first();
      const seen = new Set();
      for (let i = 1; i <= 20; i++) {
        await page.mouse.move(b.x + (b.width * 0.8 * i) / 21, b.y + b.height / 2);
        await page.waitForTimeout(30);
        seen.add(await when.innerText());
      }
      assert.ok(seen.size > 5, "the chart follows the finger");
      const after = await made(page);
      assert.ok(after - before <= 6, `${after - before} new writers for 20 moves`);
    },
  },
  {
    who: "Khanh",
    does: "opens a briefing without story cards on a slow line, and the text does not jump when the market strip comes",
    lang: "en",
    width: 390,
    tab: "world",
    async steps(page, { base, assert }) {
      await counted(page);
      // The strip's file comes last. Which one it is only the build knows: every file asked for after the briefing waits.
      let briefing = false;
      await page.route(/\/api\/digest\?section=world/, async (r) => {
        const got = await r.fetch();
        const j = await got.json();
        assert.ok(j.digest, "a briefing to take the cards from");
        for (const k of ["stories", "plainStories", "bigPicture"]) delete j.digest[k];
        briefing = true;
        await r.fulfill({ response: got, json: j });
      });
      await page.route(/\/_next\/static\/chunks\/.*\.js/, async (r) => {
        if (briefing) await new Promise((x) => setTimeout(x, 700));
        await r.continue().catch(() => {});
      });
      await page.goto(`${base}/`);
      await page.locator("main .strip-wrap .qcard").first().waitFor();
      await page.waitForTimeout(500);
      const moved = (await page.evaluate(() => window.__moved)).reduce((s, v) => s + v, 0);
      assert.ok(moved < 0.05, `the page moved by ${moved.toFixed(3)}`);
    },
  },
  {
    who: "Khanh",
    does: "goes from World to the US, and the open or closed mark is there from the first moment, so the story does not jump",
    lang: "en",
    width: 390,
    tab: "world",
    async steps(page, { base, assert }) {
      await page.addInitScript(() => {
        window.__heights = [];
        const look = () => {
          if (document.querySelector(".status-pill")) window.__heights.push(Math.round(document.querySelector(".page-head").getBoundingClientRect().height));
          if (window.__heights.length < 30) requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      await page.goto(`${base}/`);
      await page.locator("main .hero").first().waitFor();
      // Switched as the account does it, not by a tap: the browser does not count what moves after a tap.
      await page.evaluate(() => [...document.querySelectorAll(".tabbar button, .tabbar a, nav button")].find((b) => /^US\b/.test(b.innerText.trim()) || b.getAttribute("aria-label")?.startsWith("US")).click());
      await page.waitForFunction(() => window.__heights.length >= 30);
      const heights = [...new Set(await page.evaluate(() => window.__heights))];
      assert.equal(heights.length, 1, `the title's height changed: ${heights.join(", ")}`);
    },
  },
];
