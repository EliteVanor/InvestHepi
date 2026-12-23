/** V_42: "What comes next". The clock is set, so the hours are known: a release night in Seoul, and an evening in California when Hanoi has the next date. */
const rows = (page) => page.locator(".td-now ~ li:not(.td-day)");
const texts = async (list, n) => (await list.allInnerTexts()).slice(0, n).map((s) => s.replace(/\s+/g, " ").trim());

module.exports = [
  {
    who: "Min-jun",
    does: "reads the next three events with Seoul hours, from the front page",
    lang: "ko",
    width: 390,
    dark: true,
    zone: "Asia/Seoul",
    async steps(page, { base, shot, fits, assert }) {
      await page.clock.setFixedTime(new Date("2027-01-13T11:00:00Z")); // Wednesday 20:00 in Seoul
      await page.goto(base);
      const link = page.locator('a[href^="/today"]').first();
      await link.waitFor({ timeout: 30000 });
      await link.click();
      await page.waitForURL(/\/today\?/);
      await page.locator(".td-now").waitFor({ timeout: 30000 });
      assert.match(await page.locator(".td-now").innerText(), /20:00\s+서울\s+지금/);
      const [a, b, c] = await texts(rows(page), 3);
      assert.match(a, /^22:30 현지 08:30 미국 CPI /, a);
      assert.match(a, /물건값/, "says what it measures");
      assert.match(b, /^23:30 현지 09:30 개장: 미국/, b);
      assert.match(c, /^06:00 현지 수 16:00 마감: 미국/, c);
      const days = await texts(page.locator(".td-now ~ .td-day"), 2);
      assert.deepEqual(days, ["1월 14일 목요일"], "the reader's date changes once, before the close at 06:00");
      await fits();
      await shot("line");
      // All 11 markets, then only the most important: the other exchanges' hours go, the release stays.
      await page.getByRole("button", { name: "11개 시장 모두" }).click();
      const before = await rows(page).count();
      await page.getByRole("checkbox", { name: "가장 중요한 것만" }).check();
      const big = await texts(rows(page), 9);
      assert.ok(big.length < before && big.some((s) => s.includes("미국 CPI")), big.join(" | "));
    },
  },
  {
    who: "David",
    does: "sees when Hanoi opens, in Los Angeles time and on the right day",
    lang: "en",
    width: 390,
    zone: "America/Los_Angeles",
    async steps(page, { base, shot, fits, assert }) {
      const open = async (at) => {
        await page.clock.setFixedTime(new Date(at));
        await page.goto(`${base}/today?lang=en&market=vn`);
        await page.locator(".td-now").waitFor({ timeout: 30000 });
        return texts(rows(page), 6);
      };
      // Monday 15:00 in California: Hanoi's Tuesday opens at 18:00 the same evening.
      const winter = await open("2027-01-11T23:00:00Z");
      assert.match(winter[0], /^18:00 Tue 09:00 there Opens: Vietnam/, winter[0]);
      // Friday 15:00: Hanoi is on Saturday. It opens on Sunday evening for David, not on Monday.
      const friday = await open("2027-01-15T23:00:00Z");
      assert.ok(!friday.some((s) => s.includes("Vietnam")), friday.join(" | "));
      assert.match(await page.locator('[aria-labelledby="td-shut"]').innerText(), /Vietnam: opens again Sun, Jan 17, 18:00/);
      await fits();
      await shot("weekend");
      // After the clocks change on March 14, Hanoi opens an hour later on his clock, and the page says why.
      const spring = await open("2027-03-14T20:00:00Z");
      assert.match(spring[0], /^19:00 Mon 09:00 there Opens: Vietnam One hour later for you than last time/, spring[0]);
      // Another market: the address follows, and the choice at home stays what it was.
      await page.getByRole("combobox").selectOption("jp");
      await page.waitForURL(/market=jp/);
      await page.getByRole("heading", { name: /Where the index stands/ }).waitFor({ timeout: 30000 });
    },
  },
];
