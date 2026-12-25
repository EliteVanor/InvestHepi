/** V_49: the week on one page, for somebody who reads once a week. Needs seed.mjs. */
const WORDS_A_MINUTE = 200;
const wordsOf = (text) => text.split(/\s+/).filter(Boolean).length;

module.exports = [
  {
    who: "Jonas",
    does: "reads the whole week in five minutes, checks the words he met, and looks at the week before",
    lang: "de",
    width: 1440,
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      await page.locator("article.story").first().waitFor();
      await page.locator('footer a[href^="/week"]').click();
      await page.waitForURL(/\/week\?lang=de/);
      const main = page.locator("main.week");
      await main.waitFor();
      await shot("week");
      await fits();
      const minutes = wordsOf(await main.innerText()) / WORDS_A_MINUTE;
      assert.ok(minutes < 5, `${minutes.toFixed(1)} minutes from the top to the end`);
      assert.equal(await main.locator("h1").count(), 1);
      assert.match(await main.locator(".wk-end").innerText(), /Das war die Woche/, "it has an end");
      assert.doesNotMatch(await main.innerText(), /\b(jetzt kaufen|kaufen Sie|verkaufen Sie|Kursziel)\b/i, "no push to trade");
      assert.equal(await main.locator(".wk-words dt").count(), 5);
      // The markets that are folded are in the page, one tap away.
      const rows = main.locator(".day-fold tbody tr");
      assert.equal(await rows.first().isVisible(), false);
      await main.locator(".day-fold summary").click();
      assert.ok(await rows.first().isVisible());
      const quiz = main.locator(".quiz");
      await quiz.getByRole("button", { name: "Starten" }).click();
      for (let i = 0; i < 5; i++) {
        await quiz.locator(".quiz-opt").first().click();
        await quiz.locator(".quiz-row .btn-primary").click();
      }
      assert.match(await quiz.locator(".quiz-q").innerText(), /\d.*5/);
      await shot("quiz");
      const title = await main.locator("h1").innerText();
      await page.locator('.day-tabs a[href*="/week/"]').first().click();
      await page.waitForURL(/\/week\/\d{4}-\d\d-\d\d/);
      assert.notEqual(await page.locator("h1").innerText(), title);
      assert.equal(await page.locator(".day-tabs a").count(), 2, "one week back and one forward");
      await shot("before");
      await fits();
    },
  },
  {
    who: "Ana",
    does: "reads the week in Calm: no red, no green, no calls, and it opens again without a network",
    lang: "es",
    width: 360,
    tab: "world",
    async steps(page, { base, context, shot, fits, assert }) {
      await context.addInitScript(() => localStorage.setItem("ih-mode", JSON.stringify("calm")));
      await page.goto(`${base}/week`);
      const main = page.locator("main.week");
      await main.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.mode), "calm");
      assert.equal(await main.locator(".wk-calls").isVisible(), false);
      const colors = await main.locator(".num").evaluateAll((l) => [...new Set(l.map((e) => getComputedStyle(e).color))]);
      assert.ok(colors.length >= 1);
      for (const c of colors) {
        const [r, g, b] = c.match(/[\d.]+/g).map(Number);
        assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 16, `${c} is a color`);
      }
      await shot("calm");
      await fits();
      await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready);
      await page.reload();
      await page.waitForTimeout(1500);
      await context.setOffline(true);
      await page.reload();
      assert.match(await page.locator("main.week .wk-end").innerText(), /semana/, "the page kept on the phone");
    },
  },
];
