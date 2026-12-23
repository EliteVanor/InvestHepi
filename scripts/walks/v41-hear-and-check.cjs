/** V_41: the two readers no round had walked yet, as far as the app goes today. V_43 (Thu) and V_47 (Wei) make these walks longer. */
module.exports = [
  {
    who: "Thu",
    does: "reads PNJ's day and what a chart shows with the keyboard and a screen reader only",
    lang: "vi",
    width: 1280,
    zone: "Asia/Ho_Chi_Minh",
    async steps(page, { base, shot, assert }) {
      await page.goto(`${base}/stock/PNJ.VN?lang=vi`);
      await page.getByRole("heading", { name: "Nhà đầu tư nước ngoài" }).waitFor({ timeout: 30000 });
      assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1, "one title to jump to");
      assert.ok((await page.getByRole("heading").count()) >= 4, "headings to jump between");
      const flow = await page.getByRole("img", { name: /Mua trừ bán, từng phiên/ }).getAttribute("aria-label");
      assert.match(flow, /tỷ đồng/, "the newest day in words");
      // The numbers behind the picture, opened from the keyboard.
      const seen = [];
      let table = null;
      for (let i = 0; i < 60 && !table; i++) {
        await page.keyboard.press("Tab");
        const at = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: document.activeElement.innerText ?? "", has: !!document.activeElement.closest("details")?.querySelector("table") }));
        seen.push(at.text.slice(0, 30));
        if (at.tag === "SUMMARY" && at.has) {
          await page.keyboard.press("Enter");
          table = page.locator("details[open] table").first();
        }
      }
      assert.ok(table, `no table reached with Tab: ${seen.join(" | ")}`);
      assert.ok((await table.getByRole("row").count()) > 10, "one row a session");
      assert.match(await table.locator("caption").innerText(), /Mua trừ bán/, "the table says what it counts");
      const line = page.locator(".chart-canvas[aria-label*='→']");
      await line.waitFor({ timeout: 20000 });
      assert.match(await line.getAttribute("aria-label"), /PNJ\.VN, .+: .*\d.* → .*\d/, "the price line: its first and last value");
      await shot("table");
      await page.goto(`${base}/long?lang=vi`);
      const long = page.getByRole("img", { name: /^VN-Index: / });
      await long.waitFor({ timeout: 30000 });
      assert.match(await long.getAttribute("aria-label"), /\d{4}.*\d{4}/, "from when to when, and both values");
    },
  },
  {
    who: "Wei",
    does: "sees who reported a story in one tap",
    lang: "zh",
    width: 1440,
    zone: "Asia/Singapore",
    tab: "us",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const card = page.locator(".story", { hasText: "OPEC+" }).first();
      await card.waitFor({ timeout: 30000 });
      assert.match(await card.innerText(), /2 家媒体报道/, "how many outlets, before any tap");
      await card.getByRole("button", { name: "更多" }).click();
      // The made-up cards name their outlets only; a real card links each outlet's own report here.
      const said = card.locator(".story-part", { hasText: "来源" });
      await said.waitFor({ timeout: 5000 });
      assert.match(await said.innerText(), /Reuters · AP/);
      await fits();
      await shot("sources");
    },
  },
  {
    who: "Linh",
    does: "taps a word before the page has finished loading, and finds it at the same height when she closes the box",
    lang: "vi",
    width: 360,
    tab: "world",
    async steps(page, { base, assert }) {
      let letGo;
      const wait = new Promise((r) => (letGo = r));
      await page.route(/\/api\/home/, async (route) => {
        await wait;
        await route.continue().catch(() => {});
      });
      await page.goto(base);
      const word = page.locator("article.story a.term").first();
      await word.waitFor({ timeout: 15000 });
      await word.scrollIntoViewIfNeeded();
      const top = () => word.evaluate((e) => e.getBoundingClientRect().top);
      const at = await top();
      await word.click();
      const sheet = page.getByRole("dialog");
      await sheet.waitFor();
      letGo();
      await page.waitForFunction(() => document.querySelector(".home-block") && !document.querySelector(".home-wait"), null, { timeout: 15000 });
      // The waiting block has its real height by now, so push the page down by hand: the next late block may not.
      await page.evaluate(() => (document.querySelector(".home-block").style.paddingTop = "300px"));
      await page.waitForTimeout(200);
      assert.ok(Math.abs((await top()) - at) < 4, "the page behind the box stands still");
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
      assert.ok(Math.abs((await top()) - at) < 4, "the word is where it was");
    },
  },
];
