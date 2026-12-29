/** V_40, the long view: Jonas (a plan every month, reads once a week) and Mr. Hùng (savings and gold, largest text). */
module.exports = [
  {
    who: "Jonas",
    does: "sees at once how common the DAX's day was, then what a monthly plan went through, also in euros and offline",
    lang: "de",
    width: 1440,
    height: 900,
    zone: "Europe/Berlin",
    tab: "world",
    async steps(page, { base, context, shot, fits, kept, assert }) {
      // The DAX's day is set here: on a day that hardly moved (Dec 29 2026: +0.03%) the page rightly says nothing.
      await page.route("**/api/home?market=de", async (route) => {
        const day = await (await route.fetch()).json();
        await route.fulfill({ json: { ...day, index: { ...day.index, changePct: 1.24, like: { k: 31, n: 252 } } } });
      });
      await page.goto(base);
      // Said without a tap, a number of days out of a year.
      const line = page.locator(".day-text", { hasText: /Im Jahr davor (stieg|fiel) der Wert an \d+ von 2\d\d Handelstagen|An keinem der 2\d\d Handelstage/ }).first();
      await line.waitFor();
      assert.ok(await line.isVisible());
      await shot("40-home");
      await page.locator("footer.foot a[href^='/long']").click();
      await page.locator(".lg-said").waitFor();
      const h = page.locator("#lg-main");
      assert.equal(await h.innerText(), "S&P 500");
      const result = page.locator(".lg-result");
      // Both boxes, with nothing beside: this once took the whole page down.
      const said = page.locator(".lg-said");
      const plainWords = await said.innerText();
      for (const i of [0, 1]) await page.locator(".lg-check input").nth(i).check();
      assert.notEqual(await said.innerText(), plainWords);
      const main = await page.locator("main").innerText();
      assert.match(main, /Dafür gilt die letzte bekannte/, "a stand-in number is named");
      assert.match(main, /ihre eigene Schätzung/);
      for (const i of [0, 1]) await page.locator(".lg-check input").nth(i).uncheck();
      assert.equal(await said.innerText(), plainWords);
      assert.match(await page.locator(".lg-stays").innerText(), /10 Jahre\s+Endete tiefer: 1\d\s% \(1\d\d von 1\.\d{3}\)/);
      const inDollars = await result.innerText();
      assert.match(inDollars, /12[01] Einzahlungen/);
      assert.match(inDollars, /ein Jahr später begonnen/);
      await page.locator(".lg-pick select").nth(2).selectOption("EUR");
      await page.waitForFunction((had) => document.querySelector(".lg-result")?.innerText.includes("€") && document.querySelector(".lg-result").innerText !== had, inDollars);
      assert.match(await page.locator("#lg-plan").locator("xpath=..").innerText(), /Vergangenheit/);
      assert.match(page.url(), /in=EUR/);
      await page.locator(".lg-plan input").first().fill("150,50");
      assert.match(await result.innerText(), /€/);
      assert.ok(!/150/.test(page.url()), "an amount of money is not in the address");
      await page.locator(".lg-plan input").first().fill("abc");
      assert.equal(await result.locator("p").count(), 0);
      await page.locator(".lg-plan input").first().fill("150");
      // The same page without a network, from this one visit.
      await kept();
      // The browser's own cache still has the numbers for ten minutes; without it, the copy the page kept.
      await (await context.newCDPSession(page)).send("Network.clearBrowserCache");
      await context.setOffline(true);
      await page.reload();
      await page.locator(".lg-said").waitFor();
      await page.getByText("Kein Netz").waitFor();
      assert.match(await page.locator(".lg-result").innerText(), /€/, "the choice made after the page was kept");
      await context.setOffline(false);
      await shot("40-long");
      await fits();
    },
  },
  {
    who: "Hung",
    does: "compares the VN-Index with gold in the largest text and sees the worst fall of both",
    lang: "vi",
    width: 390,
    size: "largest",
    zone: "Asia/Ho_Chi_Minh",
    tab: "vn",
    async steps(page, { base, shot, fits, assert }) {
      // A set move: on a day of 0.01% the line is rightly left out (V_55, seen while Hanoi was open).
      await page.route("**/api/day?market=vn*", async (r) => {
        const res = await r.fetch();
        const d = await res.json();
        d.market = { ...d.market, pct: -1.27, like: { k: 31, n: 248 } };
        await r.fulfill({ response: res, json: d });
      });
      await page.goto(base);
      const line = page.locator(".day-card .day-text", { hasText: /Trong một năm trước đó, có \d+ trong 2\d\d phiên/ }).first();
      await line.waitFor();
      await page.locator("footer.foot a[href^='/long']").click();
      await page.locator(".lg-falls li").first().waitFor();
      assert.equal(await page.locator("#lg-main").innerText(), "VN-Index");
      assert.ok((await page.locator(".lg-falls li").count()) >= 3);
      await page.locator(".lg-pick select").nth(1).selectOption("gold");
      const table = page.locator("#lg-pair").locator("xpath=..").locator("table");
      await table.waitFor();
      const worst = await table.locator("tbody tr").nth(1).innerText();
      assert.equal((worst.match(/−\d+/g) ?? []).length, 2, worst);
      await shot("40-pair");
      await page.locator(".lg-plan input").nth(1).fill("5,5");
      await page.getByText("gửi tiết kiệm 5,5%").waitFor();
      // Nothing tells him what to do.
      assert.doesNotMatch(await page.locator("main").innerText(), /nên mua|nên bán|hãy mua|hãy bán/i);
      await fits();
    },
  },
  {
    who: "Camille",
    does: "sees past falls offered above the predictions on a day the S&P 500 fell 2.6%, and only then",
    lang: "fr",
    width: 820,
    tab: "us",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      await page.locator(".preds, .story").first().waitFor();
      await page.waitForTimeout(1500);
      const now = await page.locator(".long-offer").count();
      const fall = (l) => l.map((q) => (q.symbol === "^GSPC" ? { ...q, changePct: -2.6, stale: false, session: new Date().toISOString().slice(0, 10) } : q));
      await page.route("**/api/quotes*", async (r) => {
        const res = await r.fetch();
        const j = await res.json();
        await r.fulfill({ response: res, json: Array.isArray(j) ? fall(j) : { ...j, quotes: fall(j.quotes ?? []) } });
      });
      await page.reload();
      const offer = page.locator(".long-offer a");
      await offer.waitFor();
      assert.match(await offer.innerText(), /S&P 500.*2,6/);
      const above = await page.evaluate(() => { const [o, p] = [document.querySelector(".long-offer"), document.querySelector(".preds")]; return !p || !!(o.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING); });
      assert.ok(above, "above the predictions");
      assert.equal(now, 0, "no such line on an ordinary day");
      await shot("40-offer");
      await fits();
      await offer.click();
      await page.locator(".lg-said").waitFor();
      assert.match(page.url(), /i=sp500/);
    },
  },
];
