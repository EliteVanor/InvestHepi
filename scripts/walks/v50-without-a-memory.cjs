/** V_50: the database refuses and the owner lets AI write short-lived briefings. Needs a server started with pretend.cjs (see there). */
module.exports = [
  {
    who: "Linh",
    does: "opens Vietnam while the database refuses and can say why the VN-Index fell",
    needs: "briefingsWithoutDatabase",
    lang: "vi",
    width: 390,
    tab: "vn",
    zone: "Asia/Ho_Chi_Minh",
    async steps(page, { base, shot, fits, assert }) {
      const start = Date.now();
      await page.goto(base);
      const hero = page.locator("#story-hero, .card.hero").first();
      await hero.waitFor();
      assert.ok(Date.now() - start < 8000, "she never waits for the AI");
      await shot("first");
      // The briefing is written after somebody's request. The page asks again by itself; she just opens it a little later.
      const card = page.locator("article.story", { hasText: "Vì sao hôm nay VN-Index giảm" }).first();
      for (let i = 0; i < 12 && !(await card.count()); i++) {
        await page.waitForTimeout(2500);
        await page.reload();
        await hero.waitFor();
        await page.waitForTimeout(1500);
      }
      await card.waitFor({ timeout: 15000 });
      await fits();
      assert.match(await hero.innerText(), /không có trí nhớ/, "the page says what this briefing cannot do");
      await shot("briefing");
      await card.scrollIntoViewIfNeeded();
      const text = async () => (await card.innerText()).replace(/\s+/g, " ");
      if (!/Nhà đầu tư nước ngoài bán/.test(await text())) await card.locator("button, summary").first().click();
      assert.match(await text(), /Nhà đầu tư nước ngoài bán cổ phiếu ngân hàng nhiều hơn mua/, "the reason, in her language");
      assert.doesNotMatch(await text(), /Đính chính|Diễn biến/, "no correction and no earlier steps");
      assert.doesNotMatch(await page.locator("main").innerText(), /Lần cập nhật tới/, "no promise of the timetable, which rests");
      await shot("why");
      await fits();
    },
  },
];
