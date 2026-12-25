/**
 * V_51: a signed-in reader while the database refuses. Nothing they own may look empty, nothing may be saved over it, and what is only on
 * the device stays. Run: `NODE_PATH=$(npm root -g) node scripts/stress/unread.cjs <server whose database refuses>`, which needs
 * E2E_FAKE_AUTH=1 (never active on Vercel). Prints one line per check; exit 1 when one fails.
 */
const { chromium } = require("playwright");
const base = process.argv[2] ?? "http://localhost:3113";
const SAYS = { en: "can't be read right now", vi: "chưa đọc được dữ liệu", zh: "读不到已保存", ja: "今は読み込めません", ko: "지금 읽을 수 없습니다", es: "no se puede leer", fr: "illisible pour le moment", de: "gerade nicht lesen" };
const FOLLOWS = [{ id: "world:abc", section: "world", title: "Test", at: "2026-12-20T00:00:00Z" }];

(async () => {
  const browser = await chromium.launch();
  let bad = 0;
  const check = (ok, what) => {
    console.log(ok ? "  ok " : "  BAD", what);
    if (!ok) bad++;
  };
  for (const [lang, say] of Object.entries(SAYS)) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang, extraHTTPHeaders: { "x-test-user": "reader@example.com" } });
    await context.addInitScript(
      ([l, follows]) => {
        const first = { "ih-lang": JSON.stringify(l), "ih-tab": '"us"', "ih-follow": follows, "ih-follow-sent": '"1"' };
        for (const [k, v] of Object.entries(first)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      },
      [lang, JSON.stringify(FOLLOWS)],
    );
    const page = await context.newPage();
    const errors = [];
    const saves = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => r.method() === "PUT" && saves.push(new URL(r.url()).pathname));
    await page.goto(`${base}/`);
    await page.locator(".preds").waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1500);
    check((await page.locator(".preds").innerText()).includes(say), `${lang} predictions`);
    await page.locator(".pred-track").first().click();
    const sheet = page.locator("[role=dialog]");
    await page.waitForTimeout(1200);
    check((await sheet.innerText()).includes(say), `${lang} track record`);
    await page.keyboard.press("Escape");
    // The three forms: the reason, and no button that saves.
    for (const [row, name] of [[1, "interests"], [2, "holdings"], [3, "alerts"]]) {
      await page.goto(`${base}/`);
      await page.waitForTimeout(2000);
      await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true })));
      await sheet.waitFor({ timeout: 10_000 });
      await sheet.locator(".set-back").click(); // back to the list of settings
      await page.waitForTimeout(500);
      await sheet.locator(".set-row").nth(row).click();
      await page.waitForTimeout(1500);
      const text = await sheet.innerText();
      check(text.includes(say) && !(await sheet.locator(".btn-primary").count()), `${lang} ${name}: ${text.replace(/\n+/g, " | ").slice(-90)}`);
    }
    check((await page.evaluate(() => localStorage.getItem("ih-follow"))).includes("world:abc"), `${lang} the followed story is still on the device`);
    check(!saves.length, `${lang} nothing saved over the account ${saves}`);
    check(!errors.length, `${lang} no errors ${errors.slice(0, 2)}`);
    await context.close();
  }
  await browser.close();
  console.log(bad ? `${bad} problems` : "0 problems");
  process.exit(bad ? 1 : 0);
})();
