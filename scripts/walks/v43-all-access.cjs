/** V_43: Thu hears and reads the week of the VN-Index without a screen or a mouse; Mr. Hùng reads a whole card in the largest text with high contrast. */
module.exports = [
  {
    who: "Thu",
    does: "gets the week's shape of the VN-Index with the keyboard: in words, as a table and as tones",
    lang: "vi",
    width: 1280,
    zone: "Asia/Ho_Chi_Minh",
    tab: "vn",
    async steps(page, { base, shot, assert }) {
      // What the page plays is written down instead of heard.
      await page.addInitScript(() => {
        window.__tones = [];
        const curve = AudioParam.prototype.setValueCurveAtTime;
        AudioParam.prototype.setValueCurveAtTime = function (v, at, len) {
          window.__tones.push({ n: v.length, first: v[0], last: v[v.length - 1], len });
          return curve.call(this, v, at, len);
        };
      });
      const tab = async (name, most = 80) => {
        const seen = [];
        for (let i = 0; i < most; i++) {
          await page.keyboard.press("Tab");
          const at = await page.evaluate(() => (document.activeElement.innerText || document.activeElement.getAttribute("aria-label") || "").trim());
          seen.push(at.slice(0, 24));
          if (name.test(at)) return at;
        }
        assert.fail(`never reached ${name} with Tab: ${seen.join(" | ")}`);
      };
      await page.goto(base);
      await page.locator("#stories-h").waitFor({ timeout: 30000 });
      // The first stop skips the bars and the prices.
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.innerText), "Đến nội dung chính");
      assert.ok(await page.evaluate(() => document.activeElement.getBoundingClientRect().top >= 0), "the skip link shows itself when it has the focus");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(() => document.activeElement.id), "stories-h", "straight to the stories");
      // The market opens from the command box: typed, chosen with the arrow keys, said out loud by the box.
      await page.keyboard.press("Control+k");
      const box = page.getByRole("combobox");
      await box.waitFor();
      await page.keyboard.type("VN-Index");
      await page.waitForFunction(() => /^VN-Index/.test(document.getElementById(document.activeElement.getAttribute("aria-activedescendant"))?.innerText ?? ""), null, { timeout: 10000 });
      await page.keyboard.press("Enter");
      const sheet = page.getByRole("dialog");
      await sheet.waitFor();
      assert.match(await page.evaluate(() => document.getElementById(document.querySelector('[role="dialog"]').getAttribute("aria-labelledby")).innerText), /VN-Index|VNINDEX/, "the box says its name");
      await tab(/^5D$/);
      await page.keyboard.press("Enter");
      const picture = sheet.getByRole("img", { name: /5D\. Bắt đầu ở/ });
      await picture.waitFor({ timeout: 20000 });
      await sheet.getByRole("button", { name: "Bằng lời" }).waitFor();
      const label = await picture.getAttribute("aria-label");
      for (const part of [/Bắt đầu ở [\d.,]+ \(/, /Kết thúc ở [\d.,]+ \(/, /cao nhất/i, /thấp nhất/i, /Thay đổi lớn nhất/]) assert.match(label, part);
      await tab(/^Bằng lời$/);
      await page.keyboard.press("Enter");
      const words = await sheet.locator(".cw-words").innerText();
      assert.ok(label.endsWith(words.trim()), "the words on the page are the words of the picture");
      await tab(/^Dạng bảng$/);
      await page.keyboard.press("Enter");
      assert.ok((await sheet.locator(".cw-table tbody tr").count()) >= 5);
      await page.keyboard.press("Tab");
      assert.match(await page.evaluate(() => document.activeElement.innerText), /Nghe đường giá/);
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => window.__tones.length === 1);
      const played = await page.evaluate(() => window.__tones[0]);
      assert.equal(played.len, 5, "five seconds");
      const [first, last] = [/Bắt đầu ở ([\d.,]+)/, /Kết thúc ở ([\d.,]+)/].map((r) => Number(label.match(r)[1].replace(/[^\d]/g, "")));
      if (first !== last) assert.equal(played.last > played.first, last > first, "higher at the end is a higher tone at the end");
      assert.equal(await page.evaluate(() => document.activeElement.innerText.trim()), "Dừng", "the same button stops it");
      await shot("tones");
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.activeElement.innerText.trim() === "Nghe đường giá");
      // And it ends by itself.
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.activeElement.innerText.trim() === "Nghe đường giá", null, { timeout: 8000 });
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
    },
  },
  {
    who: "Mr. Hùng",
    does: "chooses high contrast and the largest text, and reads a whole card with nothing cut off",
    lang: "vi",
    width: 390,
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      await page.locator("#stories-h").waitFor({ timeout: 30000 });
      await page.getByRole("button", { name: "Cài đặt" }).first().click();
      await page.getByRole("button", { name: /Giao diện/ }).first().click();
      await page.getByRole("group", { name: "Cỡ chữ" }).getByRole("button", { name: "Lớn nhất" }).click();
      await page.getByRole("group", { name: "Độ tương phản" }).getByRole("button", { name: "Cao" }).click();
      const on = () => page.evaluate(() => [document.documentElement.dataset.size, document.documentElement.dataset.contrast].join());
      assert.equal(await on(), "largest,more");
      await page.keyboard.press("Escape");
      await page.reload();
      assert.equal(await on(), "largest,more", "still there the next time");
      const card = page.locator(".story").first();
      await card.waitFor({ timeout: 30000 });
      const more = card.getByRole("button", { name: "Thêm", exact: true });
      if (await more.count()) await more.first().click();
      await page.waitForTimeout(600);
      const cut = await card.evaluate((c) =>
        [...c.querySelectorAll("*")].filter((e) => !e.closest(".sr-only") && e.clientWidth > 0 && getComputedStyle(e).overflowX !== "visible" && (e.scrollWidth > e.clientWidth + 1 || (getComputedStyle(e).overflowY === "hidden" && e.scrollHeight > e.clientHeight + 2))).map((e) => `${e.tagName}.${e.className}: ${e.innerText.slice(0, 40)}`),
      );
      assert.deepEqual(cut, [], "nothing in the card is cut off");
      await fits();
      await shot("card");
    },
  },
];
