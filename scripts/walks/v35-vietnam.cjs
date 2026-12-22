/** V_35: the numbers of the day. The numbers themselves come from the live sources, so these need the network. */
module.exports = [
  {
    who: "Hung",
    does: "finds today's SJC gold price and its gap to world gold at the largest text, within two screens",
    lang: "vi",
    width: 360,
    height: 800,
    size: "largest",
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const row = page.locator(".day-row", { hasText: "Vàng SJC" }).first();
      await row.waitFor({ timeout: 30000 });
      const box = await row.boundingBox();
      assert.ok(box.y + box.height <= 1600, `the gold row ends at ${Math.round(box.y + box.height)} px`);
      const text = await row.innerText();
      assert.match(text, /\d+([.,]\d+)? triệu đồng/);
      assert.match(text, /[Vv]àng thế giới/, "the gap to world gold is in the sentence, not behind a tap");
      assert.match(text, /CafeF/, "with its source");
      await shot("gold");
      await row.locator("summary").first().click();
      await row.locator("svg").waitFor();
      await fits();
      await row.locator("h3 a").click();
      await page.getByRole("dialog").waitFor();
    },
  },
  {
    who: "David",
    does: "reads the same card in English, opens each line, and sees Hanoi's time next to his own",
    lang: "en",
    width: 1280,
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const card = page.locator(".day-card:not(.day-wait)");
      await card.locator(".day-row").first().waitFor({ timeout: 30000 });
      const asof = await card.locator(".day-asof").innerText();
      assert.match(asof, /Hanoi/, asof);
      assert.ok((asof.match(/\d\d:\d\d/g) ?? []).length >= 2 || (await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)) === "Asia/Ho_Chi_Minh", asof);
      await card.locator(".day-fold > summary").last().click();
      const more = card.locator(".day-more > summary");
      for (let i = 0; i < (await more.count()); i++) await more.nth(i).click();
      const text = await card.innerText();
      assert.match(text, /Foreign investors (bought|sold)/);
      assert.match(text, /One US dollar costs/);
      assert.doesNotMatch(text, /undefined|NaN|\{|vd\./);
      await shot("card");
      await fits();
    },
  },
];
