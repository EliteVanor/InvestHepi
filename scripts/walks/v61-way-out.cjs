/** V_61: the link at the end of every email leads to where it is turned off, also for somebody who is signed out. Accounts mode with E2E_FAKE_AUTH=1. */
const OFF = "/#alerts"; // MAIL_OFF_PATH in src/lib/alerts.ts

module.exports = [
  {
    who: "Mai",
    does: "opens the link in the 07:00 email, is asked to sign in, and stands at the switch",
    lang: "vi",
    width: 360,
    tab: "vn",
    async steps(page, { base, context, shot, fits, assert }) {
      await page.goto(base + OFF);
      const box = page.locator(".sheet[role=dialog]");
      await box.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-accounts")), true, "this walk needs a server in accounts mode");
      assert.match(await box.innerText(), /Google/, "signed out: sign in first");
      assert.equal(await page.evaluate(() => location.hash), "", "a reload does not open it again");
      await shot("sign-in");
      // Google sends every reader back to the plain front page, in the same tab.
      await context.setExtraHTTPHeaders({ "x-test-user": "mai@example.com" });
      await page.goto(base);
      await box.waitFor();
      const sw = box.getByRole("switch", { name: /Việt Nam/ });
      await sw.waitFor();
      assert.match(await box.innerText(), /07:00/);
      await shot("alerts");
      await fits();
      await page.keyboard.press("Escape");
      await box.waitFor({ state: "detached" });
      await page.reload();
      await page.locator("article.story").first().waitFor();
      await page.waitForTimeout(1500);
      assert.equal(await box.count(), 0, "once is enough");
      // Signed in already, and the app is open: the link works in the same tab too.
      await page.evaluate((h) => (location.hash = h), OFF.slice(1));
      await sw.waitFor();
    },
  },
];
