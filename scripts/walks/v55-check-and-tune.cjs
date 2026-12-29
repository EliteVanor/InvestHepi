/** V_55: what the round of checks found. */
module.exports = [
  {
    who: "Khanh",
    does: "opens what comes next on a phone network whose address is over its limit, and gets the numbers without touching anything",
    lang: "en",
    width: 390,
    async steps(page, { base, fits, assert }) {
      // One address for a whole phone network: the first answers are "slow down".
      let refused = 0;
      await page.route(/\/api\/(today|home|day)\b/, (r) => (refused < 3 ? (refused++, r.fulfill({ status: 429, headers: { "Retry-After": "6" }, json: { error: "slow down" } })) : r.fallback()));
      await page.goto(`${base}/today?lang=en&market=jp`);
      await page.getByText("The numbers did not load").waitFor();
      await page.getByRole("heading", { name: /Where the index stands: Nikkei/ }).waitFor({ timeout: 40_000 });
      await page.getByText("The numbers did not load").waitFor({ state: "detached", timeout: 10_000 }); // two answers, one after the other
      await fits();
    },
  },
  {
    who: "Khanh",
    does: "opens the long view on the same network, and the chart comes by itself",
    lang: "en",
    width: 390,
    async steps(page, { base, fits, assert }) {
      let refused = 0;
      await page.route(/\/api\/long\b/, (r) => (refused < 1 ? (refused++, r.fulfill({ status: 429, json: { error: "slow down" } })) : r.fallback()));
      await page.goto(`${base}/long?lang=en`);
      await page.locator(".lg-pick").waitFor();
      await page.locator("svg[role=img], figure svg, .chart svg").first().waitFor({ timeout: 40_000 });
      assert.equal(refused, 1);
      await fits();
    },
  },
];
