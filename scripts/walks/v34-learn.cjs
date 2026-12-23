/** V_34: words you can open. */
module.exports = [
  {
    who: "Linh",
    does: "opens a word from a story card on a small phone, reads on, and is back at the same place",
    lang: "vi",
    width: 360,
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const word = page.locator("article.story a.term").first();
      await word.waitFor({ timeout: 15000 });
      await word.scrollIntoViewIfNeeded();
      const top = () => word.evaluate((e) => e.getBoundingClientRect().top);
      const at = await top();
      const name = await word.textContent();
      await word.click();
      const sheet = page.getByRole("dialog");
      await sheet.waitFor();
      assert.ok((await sheet.innerText()).length > 80, `"${name}" is explained`);
      await shot("sheet");
      const first = await sheet.locator("h2").innerText();
      await sheet.locator(".concept-chip").first().click();
      await page.waitForFunction((h) => document.querySelector('[role="dialog"] h2')?.textContent !== h, first);
      await sheet.locator(".concept-back").click();
      assert.equal(await sheet.locator("h2").innerText(), first, "back to the first word");
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
      assert.ok(Math.abs((await top()) - at) < 4, "the word is where it was");
      assert.ok(await word.evaluate((e) => e === document.activeElement), "the keyboard is back on the word");
      await fits();
    },
  },
  {
    who: "Yuki",
    does: "finds 'bond yield' in Japanese by search, and comes back to the same search",
    lang: "ja",
    width: 375,
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(`${base}/learn`);
      await page.getByRole("searchbox").fill("利回り");
      const first = page.locator(".learn-list a").first();
      await page.waitForFunction(() => document.querySelectorAll(".learn-list").length === 1);
      assert.match(await first.innerText(), /^債券利回り/);
      await fits();
      await first.click();
      await page.waitForURL(/\/learn\/bond-yield/);
      assert.match(await page.locator("h1").innerText(), /債券利回り/);
      assert.ok(await page.getByText("Bond yield", { exact: true }).isVisible(), "with the English name");
      await shot("word");
      await fits();
      await page.goBack();
      await page.waitForFunction(() => document.querySelector("input[type=search]")?.value === "利回り");
      assert.equal(await page.locator(".learn-list").count(), 1, "still the results, not the whole list");
    },
  },
  {
    who: "Camille",
    does: "opens three words in a row in French, every finance word in them can be opened, and it works with no network",
    lang: "fr",
    width: 390,
    async steps(page, { base, context, shot, fits, assert }) {
      await page.goto(base);
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await page.getByRole("link", { name: /mots de l'argent/i }).first().click();
      await page.waitForURL(/\/learn/);
      // The plan's list of words a beginner stops at: none may stand in a text without a link.
      const hard = /\b(rendement|obligations?|dividendes?|volatilit|capitalisation|inflation|taux directeur|points? de base|liquidit)/i;
      const opened = [];
      for (let i = 0; i < 3; i++) {
        await page.locator(".learn-list a").nth(i).click();
        await page.waitForURL(/\/learn\/[a-z]/);
        const h1 = await page.locator("h1").innerText();
        const plain = await page.locator("article").evaluate((a) => {
          const c = a.cloneNode(true);
          c.querySelectorAll("a.term, h1, .legal-updated").forEach((x) => x.remove());
          return c.textContent;
        });
        assert.ok(!hard.test(plain.replace(new RegExp(h1, "gi"), "")), `"${h1}" uses ${plain.match(hard)?.[0]} without a link`);
        await fits();
        opened.push(page.url());
        await page.goBack();
        await page.waitForURL(/\/learn(\?|$)/);
      }
      await shot("list");
      await page.waitForTimeout(500); // the worker saves in the background
      await context.setOffline(true);
      await page.goto(opened[0]);
      assert.ok((await page.locator("h1").innerText()).length > 2, "a word read before opens without a network");
      await context.setOffline(false);
    },
  },
  {
    who: "Minh",
    does: "reads a story in Vietnamese with the English right under each part, and goes on to the next one the same way",
    lang: "vi",
    width: 390,
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(`${base}/day/world`);
      await page.locator(".day-title a").first().click();
      await page.waitForURL(/\/s\/world\//);
      assert.equal(await page.locator(".sp-twin").count(), 0);
      await page.locator("select[name=with]").selectOption("en");
      await page.locator(".sp-pair button").click();
      await page.waitForURL(/with=en/);
      const twins = page.locator(".sp-twin");
      assert.ok((await twins.count()) >= 4, "title, what, why and the rest");
      assert.equal(await twins.first().getAttribute("lang"), "en", "a screen reader changes its voice");
      assert.notEqual(await twins.nth(1).innerText(), await page.locator(".sp-lead").innerText());
      await fits();
      await shot("pair");
      await page.locator(".sp-near a").last().click();
      await page.waitForFunction(() => location.search.includes("with=en") && document.querySelectorAll(".sp-twin").length > 3);
    },
  },
  {
    who: "Hung",
    does: "reads the whole day on one page at the largest text, and prints it on paper without menus",
    lang: "vi",
    width: 360,
    size: "largest",
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      await page.locator(".day-link").click();
      await page.waitForURL(/\/day\/world/);
      assert.ok((await page.locator(".day-title").count()) >= 4, "every story");
      await fits();
      await shot("day");
      await page.emulateMedia({ media: "print" });
      for (const s of [".day-tabs", ".sp-actions", ".legal-foot"]) assert.ok(!(await page.locator(s).isVisible()), `${s} is not on paper`);
      assert.ok(await page.locator(".day-title").first().isVisible());
    },
  },
];
