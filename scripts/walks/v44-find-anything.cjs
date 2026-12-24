/** V_44: "Find anything". A name typed wrong, what was said on Monday, and a search that nobody else sees. Needs `seed.mjs` (it writes the last eight days). */
const monday = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - ((new Date(d.toLocaleString("en-US", { timeZone: "Asia/Seoul" })).getDay() + 6) % 7));
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);
};

module.exports = [
  {
    who: "David",
    does: 'types "vinamik" and gets Vinamilk',
    lang: "en",
    width: 390,
    zone: "America/Los_Angeles",
    async steps(page, { base, context, shot, fits, kept, assert }) {
      const seen = [];
      page.on("request", (r) => seen.push(r.url()));
      await page.goto(base);
      await page.getByRole("button", { name: "Search", exact: true }).first().click({ timeout: 30000 });
      const box = page.getByRole("searchbox", { name: "Search", exact: true });
      // Enter at once, before the answer: the first result opens when it comes.
      await box.fill("apple");
      await box.press("Enter");
      await page.waitForURL(/\/stock\/AAPL/, { timeout: 15000 });
      await page.goto(base);
      await page.getByRole("button", { name: "Search", exact: true }).first().click({ timeout: 30000 });
      await box.fill("vinamik");
      await page.getByText("Nothing has exactly this name. This is close:").waitFor({ timeout: 15000 });
      const row = page.getByRole("dialog").getByRole("button", { name: /^Vinamilk/ });
      await row.waitFor();
      await fits();
      await shot("typo");
      await box.press("Enter");
      await page.waitForURL(/\/stock\/VNM\.VN/, { timeout: 15000 });
      await page.getByRole("heading", { level: 1, name: /Vinamilk/i }).waitFor({ timeout: 15000 });
      assert.deepEqual(seen.filter((u) => /vinamik/i.test(u)), [], "what was typed is in no address");
      // On a plane: the search page opens again, and the word list on the phone answers.
      await page.goto(`${base}/search`);
      await kept();
      await page.waitForTimeout(6000); // the word list's files come three seconds after the page
      await context.setOffline(true);
      await page.reload();
      await page.getByRole("searchbox", { name: "Search", exact: true }).fill("inflation");
      await page.getByText("The search did not answer.").waitFor({ timeout: 15000 });
      await page.getByRole("link", { name: /^Inflation/ }).first().waitFor();
    },
  },
  {
    who: "Min-jun",
    does: "finds what was said on Monday, and what happened after it",
    lang: "ko",
    width: 390,
    dark: true,
    zone: "Asia/Seoul",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(`${base}/search?lang=ko`);
      await page.getByRole("searchbox", { name: "검색" }).fill("월요일");
      const first = page.locator(".fd-groups li a").first();
      await first.waitFor({ timeout: 15000 });
      assert.match(await first.getAttribute("href"), new RegExp(`^/day/${monday()}\\?lang=ko`));
      await shot("found");
      await first.click();
      await page.waitForURL(/\/day\//);
      await page.getByRole("heading", { level: 1, name: /월요일/ }).waitFor();
      await page.getByRole("heading", { name: "그날 페이지의 내용" }).waitFor();
      assert.ok((await page.getByRole("heading", { name: /유가 급등/ }).count()) > 0, "the day's stories, in Korean");
      await page.getByRole("heading", { name: "그 뒤에 일어난 일" }).waitFor();
      await fits();
      await shot("monday");
      // Back: the search is still there, with its answer.
      await page.goBack();
      await page.locator(".fd-groups li a").first().waitFor({ timeout: 15000 });
      assert.equal(await page.getByRole("searchbox", { name: "검색" }).inputValue(), "월요일");
    },
  },
  {
    who: "Thu",
    does: "searches with the keyboard alone and hears how much was found",
    lang: "vi",
    width: 1280,
    zone: "Asia/Ho_Chi_Minh",
    async steps(page, { base, assert }) {
      await page.goto(base);
      await page.locator("h1").first().waitFor({ timeout: 30000 });
      await page.waitForTimeout(1500);
      await page.keyboard.press("Control+k");
      await page.locator(".palette input").waitFor();
      await page.keyboard.type("lai suat");
      const list = page.getByRole("option");
      await list.filter({ hasText: "Lãi suất" }).first().waitFor({ timeout: 15000 });
      await page.keyboard.press("Enter");
      await page.waitForURL(/\/learn\//, { timeout: 15000 });
      await page.goto(`${base}/search?lang=vi`);
      await page.getByRole("searchbox", { name: "Tìm kiếm" }).fill("zzqqxx");
      await page.getByText("Không tìm thấy “zzqqxx”.").first().waitFor({ timeout: 15000 });
      assert.match(await page.getByRole("status").first().innerText(), /Không tìm thấy/, "said out loud");
      assert.match(await page.locator(".fd-groups").innerText(), /Chúng tôi đã tìm trong: .*công ty/, "and what was searched");
    },
  },
];
