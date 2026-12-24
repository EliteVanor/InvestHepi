/** V_47: a story over days. Its page tells the whole story, a reader follows it, and the front page starts with what changed. Needs seed.mjs. */
const shifts = (page) =>
  page.addInitScript(() => {
    window.__shift = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__shift += e.value))).observe({ type: "layout-shift", buffered: true });
  });

module.exports = [
  {
    who: "Jonas",
    does: "comes back after five days, understands the oil story from its page alone, and follows it",
    lang: "de",
    width: 1440,
    tab: "world",
    zone: "Europe/Berlin",
    async steps(page, { base, shot, fits, assert }) {
      // The link he kept is five days old: that card is deleted, its short version is not.
      await page.goto(`${base}/s/world/oil-d?lang=de`);
      assert.ok(await page.locator("main h1").first().isVisible());
      await page.locator("a", { hasText: "›" }).first().waitFor();
      await shot("old-link");
      await page.goto(`${base}/s/world/oil?lang=de`);
      const past = page.locator("#so-far");
      await past.waitFor();
      const steps = page.locator("ol.story-sofar").first().locator(":scope > li");
      // The first step, one line for what lies between, the latest two, and today.
      assert.equal(await steps.count(), 5);
      const more = page.locator(".thread-more summary");
      assert.match(await more.innerText(), /2/);
      await more.click();
      await past.scrollIntoViewIfNeeded();
      await shot("so-far");
      await fits();
      const times = await page.locator("ol.story-sofar time[datetime]").evaluateAll((l) => l.map((t) => t.dateTime));
      assert.deepEqual(times, [...times].sort(), "oldest first");
      await page.locator(".sp-follow button").click();
      assert.ok((await page.locator(".sp-follow [role=status]").innerText()).length > 20);
      await shot("follows");

      // He saw the story five days ago; the front page starts with what is new.
      await page.evaluate(() => {
        const l = JSON.parse(localStorage.getItem("ih-follow"));
        l[0].seen = new Date(Date.now() - 5 * 864e5).toISOString();
        localStorage.setItem("ih-follow", JSON.stringify(l));
      });
      await shifts(page);
      await page.goto(base);
      const row = page.locator(".follows li").first();
      await row.locator(".chip").waitFor();
      const [block, story] = await Promise.all([page.locator(".follows").boundingBox(), page.locator("article.story").first().boundingBox()]);
      assert.ok(block.y < story.y, "before the day's list");
      await page.waitForTimeout(1500);
      await shot("front");
      const shift = await page.evaluate(() => window.__shift);
      assert.ok(shift < 0.05, `the page moved by ${shift.toFixed(3)}`);
      await row.locator("a").click();
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => document.activeElement?.id), "story-oil", "the card on this page has the focus");
      assert.equal(await row.locator(".chip").count(), 0, "read, so no longer new");
      await row.locator("button").click();
      assert.equal(await page.locator(".follows").count(), 0, "nothing followed, no block");
    },
  },
  {
    who: "Linh",
    does: "follows a story from its card on a small phone, and sees PNJ's longer story on its page",
    lang: "vi",
    width: 320,
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const card = page.locator("#story-pnj");
      await card.waitFor();
      const button = card.locator('.story-tools button[aria-pressed]').first();
      await button.scrollIntoViewIfNeeded();
      await button.click();
      await page.waitForFunction(() => localStorage.getItem("ih-follow"));
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      await shot("followed");
      await fits();
      await card.locator(".story-toggle").first().click();
      await card.locator('a[href*="#so-far"]').waitFor();
      await shot("card-open");
      await page.goto(`${base}/stock/PNJ.VN?lang=vi`);
      await page.locator("#st-long").waitFor();
      await page.locator("#st-long").scrollIntoViewIfNeeded();
      await shot("company");
      await fits();
    },
  },
  {
    who: "Hùng",
    does: "follows two stories in the largest text, in Calm",
    lang: "vi",
    width: 390,
    size: "largest",
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.addInitScript(() => localStorage.setItem("ih-mode", JSON.stringify("calm")));
      await page.goto(base);
      await page.locator("article.story").first().waitFor();
      for (let i = 0; i < 2; i++) await page.locator("article.story").nth(i).locator(".story-tools button[aria-pressed]").first().click();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("ih-follow") ?? "[]").length === 2);
      await page.reload();
      await page.locator(".follows li p", { hasText: /\d/ }).first().waitFor();
      assert.equal(await page.locator(".follows li").count(), 2);
      await page.locator(".follows").scrollIntoViewIfNeeded();
      await shot("calm");
      await fits();
    },
  },
];
