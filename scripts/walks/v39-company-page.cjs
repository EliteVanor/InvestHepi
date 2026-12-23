/** V_39: one page a company. The companies' news are stand-ins (seed.mjs); prices and dates come from their sources, so the walks only check that they are there. */
const words = (page) => page.locator("main").innerText();

module.exports = [
  {
    who: "Linh",
    does: "goes from a card about PNJ to PNJ's page and back to the same card",
    lang: "vi",
    width: 375,
    zone: "Asia/Ho_Chi_Minh",
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const card = page.locator("#story-vn-pnj, [id$='pnj']").first();
      await card.waitFor({ timeout: 30000 });
      await card.scrollIntoViewIfNeeded();
      const name = card.locator("a.stock-link");
      if (!(await name.count()) || !(await name.first().isVisible())) await card.locator("button").first().click();
      await name.first().click();
      await page.waitForURL(/\/stock\/PNJ\.VN\?lang=vi/);
      assert.equal(await page.locator("h1").innerText(), "PNJ");
      await page.getByRole("heading", { name: "Nhà đầu tư nước ngoài" }).waitFor({ timeout: 30000 });
      const text = await words(page);
      assert.match(text, /PNJ bán ít vàng hơn vì người mua chờ giá/, "the card she came from is on the page");
      assert.match(text, /Nhà đầu tư nước ngoài/);
      assert.match(text, /Mô hình của chúng tôi/, "what our model said, or that it said nothing");
      await fits();
      await shot("pnj");
      await page.locator("[data-back]").click();
      await page.waitForURL((u) => u.pathname === "/");
      await card.waitFor({ timeout: 30000 });
      await page.waitForTimeout(1500);
      const box = await card.boundingBox();
      assert.ok(box.y > -box.height && box.y < 780, `back at the card she left, which is ${Math.round(box.y)} px down`);
      await shot("back");
    },
  },
  {
    who: "Min-jun",
    does: "reaches Nvidia from search in two taps",
    lang: "ko",
    width: 390,
    zone: "Asia/Seoul",
    tab: "us",
    dark: true,
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const search = page.locator("button[aria-label*='검색']:visible").first();
      await search.waitFor({ timeout: 30000 });
      await search.click();
      await page.locator(".ss-row", { hasText: "NVDA" }).click();
      await page.waitForURL(/\/stock\/NVDA\?lang=ko/);
      assert.equal(await page.locator("h1").innerText(), "Nvidia");
      await page.locator(".st-legs li").first().waitFor({ timeout: 30000 });
      assert.match(await words(page), /S&P 500/, "next to its market");
      await fits();
      await shot("nvda");
    },
  },
  {
    who: "David",
    does: "types a symbol that does not exist, then puts two companies side by side",
    lang: "en",
    width: 1280,
    zone: "America/New_York",
    async steps(page, { base, shot, fits, assert }) {
      const res = await page.goto(`${base}/stock/XQZWV?lang=en`);
      assert.equal(res.status(), 404);
      await page.locator("form input").fill("pnj.vn");
      await page.locator("form button").click();
      await page.waitForURL(/\/stock\/PNJ\.VN/);
      const beside = page.locator("section[aria-labelledby='st-compare']");
      await beside.locator("input").fill("vnm");
      await beside.locator("button").click();
      await page.waitForURL(/with=VNM/);
      await page.locator(".st-table").waitFor({ timeout: 30000 });
      assert.match(await words(page), /PNJ · Vinamilk/);
      await fits();
      await shot("two");
    },
  },
];
