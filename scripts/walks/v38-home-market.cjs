/** V_38: World starts with the reader's own market. The headlines are stand-ins: they come from publishers a build machine may not reach. */
const news = (lang, source, titles) => titles.map((title, i) => ({ title, link: `https://example.org/${lang}/${i}`, source, at: new Date(Date.now() - (i + 1) * 3600_000).toISOString(), lang }));
const NEWS = {
  jp: news("ja", "BBC News Japan", ["日銀、政策金利を据え置き", "トヨタ、来年の生産計画を発表", "円安で訪日客の消費が増加", "冬の電気代の補助を延長", "春闘の要求が出そろう"]),
  vn: news("vi", "VnExpress", ["Giá vàng tăng", "Xuất khẩu gạo lập kỷ lục", "Lãi suất tiết kiệm nhích lên"]),
  kr: news("ko", "BBC News 코리아", ["한국은행, 기준금리 동결", "수출이 석 달째 늘었다"]),
};
const withNews = async (page) => {
  // A reader without an account: what another walk saved on this server must not decide what they see.
  await page.route("**/api/settings", (route) => route.fulfill({ json: {} }));
  await page.route("**/api/home?market=*", async (route) => {
    const res = await route.fetch();
    const day = await res.json();
    if (NEWS[day.market]) Object.assign(day, { news: NEWS[day.market], missing: day.missing.filter((m) => m !== "news") });
    await route.fulfill({ json: day });
  });
};
const block = (page) => page.locator(".home-block");
const ready = (page) => block(page).locator(".day-row").first().waitFor({ timeout: 30000 });

module.exports = [
  {
    who: "Yuki",
    does: "opens World and sees the Nikkei and Japanese headlines without setting anything",
    lang: "ja",
    width: 375,
    zone: "Asia/Tokyo",
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await withNews(page);
      await page.goto(base);
      await ready(page);
      const box = block(page);
      assert.equal(await box.locator("select").inputValue(), "jp");
      const text = await box.innerText();
      assert.match(text, /推測しました/, "the guess says that it is one");
      assert.match(text, /日経平均株価は/, "the last session as a sentence");
      assert.match(text, /取引(開始|終了|再開)：.*東京/, "open or closed, and when that changes");
      assert.equal(await box.locator(".home-news a").first().innerText(), "日銀、政策金利を据え置き");
      assert.equal(await box.locator(".home-news a").first().getAttribute("lang"), "ja");
      const first = await box.locator(".home-news a").first().boundingBox();
      assert.ok(first.y < 1000, `the first headline is ${Math.round(first.y)} px down`);
      const story = await page.locator(".hero").first().boundingBox();
      assert.ok((await box.boundingBox()).y < story.y, "home comes before the world");
      await shot("home");
      await fits();
      // A word she does not know, and a company.
      await box.locator("a.term").first().click();
      const sheet = page.getByRole("dialog");
      await sheet.waitFor();
      assert.ok(await sheet.evaluate((e) => e.parentElement.parentElement === document.body), "a sheet opens over the page, not inside the card");
      await sheet.locator(".concept-chip").first().click(); // reachable: nothing lies over it
      await shot("word");
      await page.keyboard.press("Escape");
      await sheet.waitFor({ state: "detached" });
      await box.locator("summary", { hasText: "大企業" }).click();
      assert.match(await box.innerText(), /トヨタ/);
      await fits();
    },
  },
  {
    who: "Min-jun",
    does: "changes home from Korea to the US in two taps, and finds it kept",
    lang: "ko",
    width: 390,
    dark: true,
    zone: "Asia/Seoul",
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await withNews(page);
      await page.goto(base);
      await ready(page);
      const select = block(page).locator("select");
      assert.equal(await select.inputValue(), "kr");
      assert.match(await block(page).innerText(), /코스피/);
      await shot("korea");
      await select.selectOption("us"); // the phone's own list: a tap to open, a tap to pick
      await block(page).locator(".day-row", { hasText: "S&P 500" }).first().waitFor({ timeout: 30000 });
      assert.equal(await block(page).locator(".home-guess").count(), 0, "his choice, no guess any more");
      const clock = await block(page).locator(".home-clock").innerText();
      assert.match(clock, /뉴욕/, clock);
      assert.ok(clock.match(/\d\d:\d\d/g).length === 2, `New York's hour and his own: ${clock}`);
      await shot("us");
      await fits();
      await page.reload();
      await ready(page);
      assert.equal(await select.inputValue(), "us");
      await select.selectOption("none");
      assert.equal(await block(page).count(), 0, "or none at all");
      await page.reload();
      await page.locator(".hero").first().waitFor();
      assert.equal(await block(page).count(), 0);
    },
  },
  {
    who: "David-home",
    does: "picks Vietnam in English and gets there in his own time zone",
    lang: "en",
    width: 390,
    zone: "America/Los_Angeles",
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await withNews(page);
      await page.goto(base);
      await ready(page);
      assert.equal(await block(page).locator("select").inputValue(), "us");
      await block(page).locator("select").selectOption("vn");
      await block(page).locator(".day-row", { hasText: "VN-Index" }).first().waitFor({ timeout: 30000 });
      const text = await block(page).innerText();
      assert.match(text, /The VN-Index (rose|fell|is|hardly|has)/);
      assert.match(text, /Hanoi · .*your time/);
      assert.match(text, /These headlines are in: Vietnamese\./);
      assert.doesNotMatch(text, /undefined|NaN|[{}]|home\./);
      const tall = Math.round((await block(page).boundingBox()).height);
      assert.ok(tall < 800, `the news is not pushed far down: the block is ${tall} px high`);
      await shot("vietnam");
      await fits();
      // On a phone the way to the market's own page is the tab bar, and the rest of the block opens with a tap.
      await block(page).locator("summary", { hasText: "Large companies" }).click();
      assert.match(await block(page).getByRole("link", { name: "Closing days for your calendar" }).getAttribute("href"), /market=vn&lang=en/);
      await page.setViewportSize({ width: 1024, height: 800 });
      await block(page).getByRole("button", { name: /Open the page: Vietnam/ }).click();
      await page.getByRole("heading", { level: 1, name: "Vietnam" }).waitFor();
    },
  },
];
