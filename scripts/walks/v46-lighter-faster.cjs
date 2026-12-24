/** V_46: lighter and faster. An old phone on slow 4G reads the first story, ten tab changes stay smooth, and "Save data" does what it says. */
const slow = async (context, page) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
};
const sections = (page, kind) => {
  const asked = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname === `/api/${kind}`) asked.push({ section: u.searchParams.get("section"), ids: u.searchParams.has("ids") });
  });
  return asked;
};

module.exports = [
  {
    who: "Linh",
    does: "reads the first story on an old phone with slow 4G, and changes tabs ten times",
    lang: "vi",
    width: 360,
    tab: "vn",
    async steps(page, { base, context, shot, fits, assert }) {
      await slow(context, page);
      const news = sections(page, "news");
      await page.addInitScript(() => {
        window.__shift = 0;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__shift += e.value))).observe({ type: "layout-shift", buffered: true });
      });
      const from = Date.now();
      await page.goto(base);
      await page.locator("article.story h3").first().waitFor({ timeout: 15_000 });
      const story = Date.now() - from;
      assert.ok(story < 6000, `the first story after ${story} ms`);
      await shot("first-story");
      await page.waitForTimeout(6000);
      const shift = await page.evaluate(() => window.__shift);
      assert.ok(shift < 0.03, `the page moved by ${shift.toFixed(3)} while it loaded`);
      // The hidden sections send ids for the dots, not sixty headlines each.
      assert.ok(news.some((n) => n.section === "vn" && !n.ids) && news.filter((n) => n.section !== "vn").every((n) => n.ids), JSON.stringify(news));
      const taps = [];
      for (let i = 0; i < 10; i++) {
        taps.push(
          await page.evaluate(async (i) => {
            const bar = [...document.querySelectorAll(".tabbar button")];
            const to = bar[1 + (i % 3)];
            const t = performance.now();
            to.click();
            await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
            return performance.now() - t;
          }, i),
        );
        await page.waitForTimeout(900);
      }
      const worst = Math.max(...taps);
      assert.ok(worst < 800, `the slowest tab change took ${Math.round(worst)} ms on this phone`);
      // The list of the tab that is open now is the whole one.
      await page.locator("#headlines").waitFor({ timeout: 15_000 });
      await fits();
    },
  },
  {
    who: "Ana",
    does: "has data saving on in the phone: only her section loads, nothing moves or blurs, and she can switch it off",
    lang: "es",
    width: 360,
    tab: "us",
    async steps(page, { base, shot, fits, assert }) {
      await page.addInitScript(() => Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true, addEventListener() {}, removeEventListener() {} } }));
      const digest = sections(page, "digest");
      await page.goto(base);
      await page.locator("article.story h3").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(4000);
      assert.deepEqual([...new Set(digest.map((d) => d.section))], ["us"], "only the section she reads");
      const look = () =>
        page.evaluate(() => ({
          on: document.documentElement.hasAttribute("data-saver"),
          ambient: getComputedStyle(document.querySelector(".ambient")).display,
          blur: [...document.querySelectorAll("body *")].filter((e) => !["", "none"].includes(getComputedStyle(e).backdropFilter)).length,
        }));
      assert.deepEqual(await look(), { on: true, ambient: "none", blur: 0 });
      await shot("saving");
      await page.locator(".tabbar button").nth(1).click();
      await page.locator("article.story h3").first().waitFor({ timeout: 30_000 });
      assert.ok(digest.some((d) => d.section === "world"), "another tab loads when it is opened");
      await page.getByRole("button", { name: "Ajustes" }).first().click();
      await page.getByRole("button", { name: /^Apariencia/ }).click();
      const group = page.getByRole("group", { name: "Ahorrar datos" });
      await group.waitFor({ timeout: 15_000 });
      assert.equal(await group.getByRole("button", { name: "Sí" }).getAttribute("aria-pressed"), "true", "the choice shown is the device's");
      await group.getByRole("button", { name: "No" }).click();
      assert.equal((await look()).on, false);
      await fits();
      await page.reload();
      await page.locator("article.story h3").first().waitFor({ timeout: 30_000 });
      assert.equal((await look()).on, false, "her choice wins over the device, also after a reload");
    },
  },
  {
    who: "Wei",
    does: "opens the page on a wide screen three times, with the panels as he left them: nothing jumps",
    lang: "zh",
    width: 1440,
    tab: "us",
    async steps(page, { base, shot, assert }) {
      await page.addInitScript(() => {
        window.__shift = 0;
        new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__shift += e.value))).observe({ type: "layout-shift", buffered: true });
      });
      // A visitor, then somebody who was signed in here, then the same with both panels folded (it was 0.7 before V_46).
      for (const kept of [{}, { "ih-in": "1", "ih-side": "rail" }, { "ih-in": "1", "ih-side": "rail", "ih-dock": "closed" }]) {
        await page.goto(base);
        await page.evaluate((o) => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)), kept);
        await page.goto(`${base}/?again`);
        const left = await page.evaluate(() => document.querySelector("main").getBoundingClientRect().left);
        await page.locator("article.story h3").first().waitFor({ timeout: 30_000 });
        await page.waitForTimeout(2500);
        const [shift, now] = await page.evaluate(() => [window.__shift, document.querySelector("main").getBoundingClientRect().left]);
        // Whoever turns out to be signed out loses the Ask AI panel once: only that may move the page.
        const limit = kept["ih-in"] ? 0.3 : 0.05;
        assert.ok(shift < limit, `${JSON.stringify(kept)}: the page moved by ${shift.toFixed(3)} (${left} to ${now})`);
      }
      await shot("wide");
    },
  },
  {
    who: "Jonas",
    does: "loses the connection while the lower half loads: the page says so and helps",
    lang: "de",
    width: 1440,
    tab: "world",
    async steps(page, { base, context, shot, assert }) {
      // Everything the first screen needs arrives; the files asked for after the first story do not.
      let cut = false;
      await context.route(/\/_next\/static\/chunks\/.*\.js/, (r) => (cut ? r.abort() : r.continue()));
      await Promise.all([page.waitForResponse((r) => r.url().includes("/api/digest")), page.goto(base, { waitUntil: "commit" })]);
      cut = true;
      await page.locator("article.story h3").first().waitFor({ timeout: 30_000 });
      const note = page.locator(".part-missing");
      await note.first().waitFor({ timeout: 20_000 });
      const wide = await page.evaluate(() => document.querySelector("main").getBoundingClientRect().width);
      assert.ok(wide > 500, `the page keeps its width without its sidebar: ${wide} px`);
      await shot("missing");
      cut = false;
      await note.first().getByRole("button").click();
      await page.locator("#headlines").waitFor({ timeout: 30_000 });
      assert.equal(await note.count(), 0);
    },
  },
];
