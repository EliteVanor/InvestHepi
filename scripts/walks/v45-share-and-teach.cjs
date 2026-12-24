/** V_45: "Share and teach". A gold story for a father in large words, a Vietnamese version from an English phone, and a sheet for a class. Needs `seed.mjs`. */

/** The device's share sheet, written down instead of shown. */
const shareSheet = (page) =>
  page.addInitScript(() => {
    window.__sent = [];
    Object.defineProperty(navigator, "share", { configurable: true, value: async (o) => void window.__sent.push(o) });
  });
const sent = async (page) => {
  await page.waitForFunction(() => window.__sent.length > 0, null, { timeout: 10000 });
  return page.evaluate(() => window.__sent.at(-1));
};
/** The one who gets the link: another phone, nothing stored, its own language. */
const other = async (context, locale) => {
  const c = await context.browser().newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, locale });
  return { c, page: await c.newPage() };
};
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

module.exports = [
  {
    who: "Linh",
    does: "sends her father the gold story in large words",
    lang: "vi",
    width: 360,
    tab: "vn",
    async steps(page, { base, context, shot, fits, assert }) {
      await shareSheet(page);
      await page.goto(`${base}/?s=vn`);
      const card = page.locator("article.story", { hasText: "PNJ bán ít vàng hơn" }).first();
      await card.waitFor({ timeout: 30000 });
      await card.getByRole("button", { name: "Chia sẻ tin này" }).click();
      const box = page.getByRole("dialog", { name: "Giải thích cho..." });
      await box.waitFor();
      await box.getByRole("radio", { name: /^Bố mẹ/ }).check();
      const text = await box.locator(".tell-text").innerText();
      assert.match(text, /Giá vàng lên xuống mỗi ngày/);
      assert.match(text, /chuyển tiền gấp/, "the sign of a scam goes with it");
      await fits();
      await shot("send");
      await box.getByRole("button", { name: "Gửi", exact: true }).click();
      const o = await sent(page);
      assert.equal(o.text, text, "what is sent is what stood there");
      assert.match(o.url, /\/tell\/vn\/pnj\?hl=vi$/, "the address says nothing about Linh");
      // Her father's phone.
      const dad = await other(context, "vi-VN");
      await dad.page.goto(o.url);
      await dad.page.getByRole("heading", { level: 1, name: /PNJ bán ít vàng hơn/ }).waitFor();
      const size = await dad.page.evaluate(() => parseFloat(getComputedStyle([...document.querySelectorAll("main p")].find((p) => /Giá vàng/.test(p.textContent))).fontSize));
      assert.ok(size >= 21, `large words: ${size} px`);
      assert.ok((await wide(dad.page)) <= 0);
      assert.equal(await dad.page.getByRole("link", { name: /Đây có phải lừa đảo/ }).first().isVisible(), true);
      const picture = await dad.page.request.get(`${base}/tell/vn/pnj/image?lang=vi`);
      const png = await picture.body();
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
      await dad.c.close();
    },
  },
  {
    who: "David",
    does: "sends a Vietnamese version to his mother, and she switches it with one tap",
    lang: "en",
    width: 390,
    zone: "America/Los_Angeles",
    async steps(page, { base, context, shot, fits, assert }) {
      await shareSheet(page);
      await page.goto(base);
      const card = page.locator("article.story", { hasText: "Oil jumps after OPEC+" }).first();
      await card.waitFor({ timeout: 30000 });
      await card.getByRole("button", { name: "Share this story" }).click();
      const box = page.getByRole("dialog", { name: "Explain it to..." });
      await box.getByRole("radio", { name: /^My parents/ }).check();
      await box.getByLabel("Language").selectOption("vi");
      await box.locator(".tell-text", { hasText: "Khi dầu đắt lên" }).waitFor({ timeout: 10000 });
      assert.equal(await box.getByText("The link opens in Vietnamese.").isVisible(), true, "the sheet still speaks English");
      await fits();
      await shot("send");
      await box.getByRole("button", { name: "Send", exact: true }).click();
      const o = await sent(page);
      assert.match(o.text, /^Giá dầu tăng mạnh/);
      assert.match(o.url, /\/tell\/world\/oil\?lang=vi$/);
      // Her phone is in English, as David set it up: the page is Vietnamese all the same, and one tap changes it.
      const mother = await other(context, "en-US");
      await mother.page.goto(o.url);
      await mother.page.getByRole("heading", { level: 1, name: /Giá dầu tăng mạnh/ }).waitFor();
      await mother.page.getByRole("link", { name: "Read in English ›" }).click();
      await mother.page.getByRole("heading", { level: 1, name: /Oil jumps after OPEC/ }).waitFor();
      await mother.page.getByRole("link", { name: "Tiếng Việt", exact: true }).click();
      await mother.page.getByRole("heading", { level: 1, name: /Giá dầu tăng mạnh/ }).waitFor();
      assert.equal(await mother.page.evaluate(() => localStorage.getItem("ih-lang")), null, "the app's own language is not touched");
      await mother.c.close();
    },
  },
  {
    who: "Camille",
    does: "prints a sheet for her class: questions on the front, answers on the back",
    lang: "fr",
    width: 1280,
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(`${base}/day/world?lang=fr`);
      await page.goto(`${base}/tell/world/oil?to=class&lang=fr`);
      await page.getByRole("heading", { level: 2, name: "Questions" }).waitFor();
      await fits();
      await shot("class");
      for (const format of ["A4", "Letter"]) {
        const pdf = (await page.pdf({ format })).toString("latin1");
        assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 2, `one sheet of two sides on ${format}`);
      }
      await page.emulateMedia({ media: "print" });
      assert.equal(await page.locator(".page-langs").isVisible(), false, "no buttons on paper");
      assert.equal(await page.locator(".ts-lines").first().isVisible(), true, "lines to write on");
    },
  },
];
