/** V_48: any sentence of a card can be checked in one tap, and the last correction is two taps away. Needs seed.mjs. */
module.exports = [
  {
    who: "Wei",
    does: "opens the source of a sentence in one tap, sees that two reports disagree, and finds the last correction in two taps",
    lang: "zh",
    width: 390,
    tab: "world",
    async steps(page, { base, context, shot, fits, assert }) {
      await context.route("https://example.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>report</title>" }));
      await page.goto(base);
      const card = page.locator("#story-oil");
      const source = card.locator(".cite").first();
      await source.waitFor();
      await source.scrollIntoViewIfNeeded();
      await shot("card");
      await fits();
      assert.match(await source.getAttribute("aria-label"), /1.*Reuters/);
      const [report] = await Promise.all([context.waitForEvent("page"), source.click()]);
      assert.equal(new URL(report.url()).href, "https://example.com/oil-1", "one tap: the report itself");
      await report.close();
      // The reports do not agree, each in its own words.
      const differ = card.locator(".differ:not(.fixes)");
      assert.deepEqual(await differ.locator("q").allInnerTexts(), ["cut of 1.5 million barrels", "cut of 1.2 million barrels"]);
      assert.equal(await page.locator("#story-whale .cite").count(), 0, "a card without sources in its text looks as before");
      // Tap one: how this is made. Tap two: the corrections.
      await page.locator('.story-trust a[href^="/how"]').first().click();
      await page.waitForURL(/\/how/);
      await shot("how");
      await fits();
      assert.ok((await page.locator("#record ~ ul li").count()) >= 1, "the record so far");
      await page.locator('main a[href^="/corrections"]').first().click();
      await page.waitForURL(/\/corrections/);
      const first = page.locator(".fix-list li").first();
      assert.match(await first.innerText(), /They are a draft/, "the newest first");
      await shot("corrections");
      await fits();
      await first.locator("a").click();
      await page.waitForURL(/\/s\/world\/chips/);
      assert.match(await page.locator(".fixes").innerText(), /They are a draft/, "on the card as well");
    },
  },
  {
    who: "Wei",
    does: "read a card before its number changed, and is told so on the next visit",
    lang: "en",
    width: 1280,
    tab: "world",
    async steps(page, { base, shot, assert }) {
      await page.addInitScript(() => localStorage.setItem("ih-stories", JSON.stringify({ world: { oil: new Date(Date.now() - 2 * 864e5).toISOString(), fed: new Date().toISOString() } })));
      await page.goto(base);
      const card = page.locator("#story-oil");
      await card.locator(".chip.mark.corrected").waitFor();
      assert.match(await card.locator(".fixes").innerText(), /You read the older version[\s\S]*1\.2 million[\s\S]*1\.5 million/);
      assert.equal(await page.locator("#story-fed .chip.mark").count(), 0);
      await card.scrollIntoViewIfNeeded();
      await shot("corrected");
      // The numbers in the text are the numbers in the list of sources.
      await card.getByRole("button", { name: "More" }).click();
      await shot("open");
    },
  },
  {
    who: "The owner",
    does: "turns a reader's report into a correction in one step, and it stands on the card",
    lang: "en",
    width: 390,
    tab: "us",
    async steps(page, { base, context, shot, fits, assert }) {
      const card = page.locator("#story-japan");
      await page.goto(base);
      await card.waitFor();
      await card.getByRole("button", { name: "More" }).click();
      await card.getByRole("button", { name: "Report a problem" }).click();
      await card.getByRole("button", { name: "Wrong fact" }).click();
      await card.getByRole("textbox").fill("It is the fastest in thirty years, not ever.");
      await card.getByRole("button", { name: "Send" }).click();
      await card.locator(".story-report-done").waitFor();
      await context.setExtraHTTPHeaders({ "x-test-user": "owner@example.com" });
      await page.goto(base);
      await card.waitFor();
      await page.keyboard.press("Control+k");
      await page.locator("[role=dialog] input").first().fill("Settings");
      await page.keyboard.press("Enter");
      await page.locator(".set-row", { hasText: "Status" }).click();
      const row = page.locator(".sheet .row", { hasText: "It is the fastest in thirty years" }).first();
      await row.waitFor();
      await row.getByRole("button", { name: /Correct the card/ }).click();
      await row.getByRole("textbox").fill("The pay rise is the largest in thirty years, not the largest ever.");
      await row.scrollIntoViewIfNeeded();
      await shot("correct");
      await fits();
      await row.getByRole("button", { name: "Publish the correction" }).click();
      await row.locator("[role=status]").waitFor();
      await page.goto(`${base}/s/us/japan?lang=en`);
      assert.match(await page.locator(".fixes").innerText(), /largest in thirty years/);
      await page.goto(`${base}/corrections?lang=en`);
      assert.match(await page.locator(".fix-list li").first().innerText(), /largest in thirty years/);
    },
  },
];
