/** V_36: the pages for beginners. */
module.exports = [
  {
    who: "Camille",
    does: "opens the site for the first time, reaches lesson 1 in one tap, answers, and comes back to lesson 2",
    lang: "fr",
    width: 390,
    async steps(page, { base, context, shot, fits, assert }) {
      await page.goto(base);
      const line = page.locator(".new-here a");
      await line.waitFor({ timeout: 20000 });
      const tall = (await page.locator(".new-here").boundingBox()).height;
      assert.ok(tall <= 64, `one line, not ${Math.round(tall)} px`);
      await shot("front");
      await fits();
      await line.click();
      await page.waitForURL(/\/start\?lang=fr/);
      const first = page.locator("#lesson-1");
      assert.ok(await first.evaluate((d) => d.open));
      assert.match(await first.innerText(), /indice/);
      await first.locator(".quiz-opt").nth(0).click();
      assert.match(await first.locator(".quiz-answer").innerText(), /Pas tout à fait/);
      await shot("lesson");
      await first.locator(".quiz-row a").click();
      const second = page.locator("#lesson-2");
      await page.waitForFunction(() => document.querySelector("#lesson-2").open && !document.querySelector("#lesson-1").open);
      const y = (await second.boundingBox()).y;
      assert.ok(y >= 0 && y < 200, `lesson 2 starts at ${Math.round(y)} px`);
      await fits();
      // Tomorrow: the front page no longer asks, and the lessons go on where they stopped.
      const later = await context.newPage();
      await later.goto(base);
      await later.locator(".foot").waitFor({ timeout: 20000 });
      assert.equal(await later.locator(".new-here").count(), 0);
      await later.goto(`${base}/start?lang=fr`);
      await later.waitForFunction(() => document.querySelector("#lesson-2").open);
      assert.equal(await later.locator(".lesson-done").count(), 1);
      await later.close();
      await page.goto(`${base}/start?lang=fr#lesson-5`);
      await page.waitForFunction(() => document.querySelector("#lesson-5").open);
      await page.locator(".calc > summary").click();
      await page.locator(".calc input").nth(2).fill("0,2");
      assert.match((await page.locator(".calc-result").innerText()).replace(/\s/g, " "), /25 492/);
      await fits();
    },
  },
  ...[
    { who: "Linh", lang: "vi", width: 360 },
    { who: "Hung", lang: "vi", width: 390, size: "largest" },
  ].map((p) => ({
    ...p,
    does: "answers eight questions about a Zalo group, learns the three signs and what to do, and nothing leaves the phone",
    async steps(page, { base, context, shot, fits, assert }) {
      await page.goto(`${base}/safe?lang=vi`);
      await page.locator(".scam-list").waitFor();
      await page.waitForLoadState("networkidle");
      const sent = [];
      page.on("request", (r) => r.method() !== "GET" || /\/api\//.test(r.url()) ? sent.push(r.url()) : null);
      const answers = [0, 1, 0, 1, 0, 1, 2, 1]; // yes to: a promised profit, a private group, a private account
      for (const [i, a] of answers.entries()) await page.locator(".scam-list li").nth(i).locator("label").nth(a).click();
      const result = await page.locator(".scam-result").innerText();
      assert.match(result, /3 dấu hiệu/);
      assert.match(result, /nhóm chat kín/);
      assert.match(result, /Không trả tiền/);
      assert.doesNotMatch(result, /an toàn/);
      assert.match(await page.locator("#official").innerText(), /ssc\.gov\.vn/);
      await page.locator(".scam-count").scrollIntoViewIfNeeded();
      await shot("result");
      await fits();
      assert.deepEqual(sent, [], "the answers stay on the device");
      assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes("promise"));
      await page.locator("#paid summary").click();
      assert.match(await page.locator("#paid").innerText(), /ngân hàng/);
      // Opened once, from a link: it opens again on the bus.
      const kept = () => page.evaluate(async () => !!navigator.serviceWorker.controller && (await (await caches.open("ih-read-1")).keys()).length > 0);
      for (let i = 0; i < 40 && !(await kept()); i++) await page.waitForTimeout(250);
      await context.setOffline(true);
      await page.reload();
      await page.locator(".scam-list li").nth(0).locator("label").nth(0).click();
      assert.match(await page.locator(".scam-result").innerText(), /1 dấu hiệu/);
      await context.setOffline(false);
    },
  })),
];
