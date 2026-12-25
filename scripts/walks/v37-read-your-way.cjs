/** V_37: Calm, Quick, Full; listening to the day; a story kept for later. The voice is a stand-in: a browser here has none. */

/** A device with one Vietnamese voice that reads each part in `ms`. */
const fakeVoice = (ms) => {
  const said = (window.__said = []);
  let timers = [];
  class U extends EventTarget {
    constructor(text) {
      super();
      this.text = text;
      this.rate = 1;
    }
  }
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => [{ lang: "vi-VN", name: "Test" }],
    cancel() {
      timers.forEach(clearTimeout);
      timers = [];
    },
    speak(u) {
      if (!u.text) return;
      timers.push(setTimeout(() => (said.push({ text: u.text, rate: u.rate }), u.onstart?.()), 5), setTimeout(() => u.onend?.(), ms));
    },
  });
  Object.defineProperty(window, "speechSynthesis", { value: synth });
  window.SpeechSynthesisUtterance = U;
};
const hue = "(c) => { const m = c.match(/[\\d.]+/g).map(Number); return m[3] === 0 ? 0 : Math.max(m[0], m[1], m[2]) - Math.min(m[0], m[1], m[2]); }";

module.exports = [
  {
    who: "Ana",
    does: "picks Calm on her first visit, reaches the end, and finds it the same after a reload",
    lang: "es",
    width: 360,
    tab: "us",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      const last = (await page.locator("article.story").last().getAttribute("id")).slice("story-".length);
      await page.locator(".read-line").getByRole("button", { name: "Calma" }).click();
      const end = page.locator(".story-done");
      await end.waitFor();
      assert.equal(await page.locator("article.story").count(), 3);
      for (const gone of [".preds", ".markets", ".day-card", "#headlines", ".status-pill", ".badge", ".hero .mood"]) assert.equal(await page.locator(gone).filter({ visible: true }).count(), 0, `${gone} is not in Calm`);
      assert.match(await end.innerText(), /Eso es todo por hoy/);
      // About 200 words a minute, titles and all: under two minutes.
      // The links of the foot come after "that is all for today" and are not part of the read.
      const count = async (l) => (await l.innerText()).split(/\s+/).length;
      const words = (await count(page.locator("main"))) - (await count(page.locator("footer.foot")));
      assert.ok(words < 360, `${words} words from the top to the end`);
      await shot("calm");
      await fits();
      await page.addInitScript(() => {
        // Every block another way of reading would have shown, even for one frame.
        window.__seen = new Set();
        new MutationObserver(() => ["preds", "markets", "day-card", "status-pill"].forEach((c) => document.querySelector(`.${c}`)?.offsetParent && getComputedStyle(document.querySelector(`.${c}`)).visibility === "visible" && window.__seen.add(c))).observe(document, { childList: true, subtree: true, attributes: true });
      });
      await page.reload();
      await end.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.mode), "calm");
      assert.deepEqual(await page.evaluate(() => [...window.__seen]), [], "nothing of the other ways flashed by");
      assert.equal(await page.locator(".read-line").count(), 0, "asked once");
      // A friend sends a story that Calm leaves out: it opens all the same, and there are still three.
      await page.goto(`${base}/?s=us&story=${last}`);
      await page.waitForFunction((id) => document.activeElement?.id === `story-${id}`, last);
      assert.equal(await page.locator("article.story").count(), 3);
    },
  },
  {
    who: "Hung",
    does: "listens to the whole day with one tap, slower, and it goes on when he opens another tab",
    lang: "vi",
    width: 390,
    size: "largest",
    tab: "vn",
    async steps(page, { base, context, shot, fits, assert }) {
      await context.addInitScript(`(${fakeVoice})(60)`);
      await page.goto(base);
      await page.locator(".day-row").first().waitFor({ timeout: 30000 });
      const titles = await page.locator("article.story .story-title").allInnerTexts();
      await page.locator(".hero").getByRole("button", { name: "Nghe" }).click();
      const player = page.locator(".player");
      await player.waitFor();
      await player.getByLabel("Tốc độ").selectOption("0.8");
      await shot("player");
      await fits();
      const box = await player.boundingBox();
      const bar = await page.locator(".tabbar").boundingBox();
      assert.ok(box.y + box.height <= bar.y, "the player leaves the tabs free");
      await page.locator(".tabbar").getByRole("button", { name: "Mỹ" }).click();
      await player.getByText("Đã đọc hết.").waitFor({ timeout: 60000 });
      const said = await page.evaluate(() => window.__said);
      const all = said.map((s) => s.text).join(" ");
      for (const t of titles) assert.ok(all.includes(t.slice(0, 40)), `read: ${t}`);
      assert.match(all, /Vàng SJC/, "with the numbers of the day");
      assert.ok(said.at(-1).rate === 0.8, "at the speed he chose");
      await player.getByRole("button", { name: "Đóng trình nghe" }).click();
      assert.equal(await player.count(), 0);
    },
  },
  {
    who: "Jonas",
    does: "reads in Calm on a wide screen and finds no red or green number, also inside an open card",
    lang: "de",
    width: 1440,
    height: 900,
    tab: "world",
    async steps(page, { base, shot, fits, assert }) {
      await page.goto(base);
      await page.locator(".read-line").getByRole("button", { name: "Ruhig" }).click();
      await page.locator(".story-done").waitFor();
      const more = page.locator("article.story .story-toggle[aria-expanded=false]");
      while (await more.count()) await more.first().click();
      const colored = await page.evaluate(`(() => { const hue = ${hue}; return [...document.querySelectorAll("body *")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && /\\d+[.,]?\\d*\\s?%/.test(n.data))).filter((e) => { const s = getComputedStyle(e); return hue(s.color) > 40 || hue(s.backgroundColor) > 40; }).map((e) => e.className + ": " + e.textContent.slice(0, 40)); })()`);
      assert.deepEqual(colored, []);
      await shot("calm");
      await fits();
    },
  },
  {
    who: "David",
    does: "switches while reading the third story and it stays under his eyes, then keeps it for later",
    lang: "en",
    width: 390,
    tab: "us",
    async steps(page, { base, shot, assert }) {
      await page.goto(base);
      const third = page.locator("article.story").nth(2);
      await third.waitFor({ timeout: 30000 });
      await page.waitForTimeout(1500);
      const id = await third.getAttribute("id");
      const here = page.locator(`#${id}`);
      await here.evaluate((e) => window.scrollBy({ top: e.getBoundingClientRect().top - 100, behavior: "instant" }));
      const top = () => here.evaluate((e) => Math.round(e.getBoundingClientRect().top));
      const before = await top();
      for (const way of ["Calm", "Full", "Quick", "Calm", "Quick"]) {
        // In the settings, as somebody in the middle of the page would.
        await page.getByRole("button", { name: "Settings" }).first().click();
        await page.getByRole("dialog").getByText("Appearance", { exact: false }).first().click();
        await page.getByRole("dialog").getByRole("button", { name: way, exact: true }).click();
        await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
        await page.waitForTimeout(1200); // the day card loads above it
        const now = await top();
        assert.ok(Math.abs(now - before) <= 4, `${way}: the story moved from ${before} to ${now} px`);
      }
      const title = await here.locator(".story-title").innerText();
      await here.getByRole("button", { name: "Save this story" }).click();
      await page.reload();
      await page.getByRole("button", { name: /^Saved stories \(1\)/ }).click();
      const kept = page.locator("article.saved-story");
      assert.ok((await kept.innerText()).includes(title));
      await shot("saved");
      await kept.getByRole("button", { name: "Remove from saved stories" }).click();
      await page.getByText("Nothing saved yet").waitFor();
    },
  },
  {
    who: "Linh",
    does: "takes her saved story to another phone as one file, which also opens in any browser",
    lang: "vi",
    width: 360,
    tab: "vn",
    async steps(page, { base, context, shot, fits, assert }) {
      await page.goto(base);
      const card = page.locator("article.story").first();
      await card.getByRole("button", { name: "Lưu tin này" }).click();
      const title = await card.locator(".story-title").innerText();
      const list = page.getByRole("button", { name: /^Tin đã lưu/ });
      await list.click();
      await page.evaluate(() => (navigator.canShare = () => false)); // a phone without a share sheet for files
      const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Lưu thành tệp" }).click()]);
      const path = await file.path();
      await shot("saved");
      await fits();
      const html = require("fs").readFileSync(path, "utf8");
      const plain = await context.browser().newPage({ viewport: { width: 360, height: 700 }, javaScriptEnabled: false });
      await plain.setContent(html);
      assert.ok((await plain.locator("body").innerText()).includes(title), "readable without the app");
      await plain.close();
      // The other phone: nothing saved there yet.
      const other = await context.browser().newContext({ viewport: { width: 360, height: 700 } });
      await other.addInitScript(() => localStorage.setItem("ih-lang", '"vi"'));
      const p2 = await other.newPage();
      await p2.goto(base);
      await p2.getByRole("button", { name: /^Tin đã lưu/ }).click();
      const add = async (f) => (await Promise.all([p2.waitForEvent("filechooser"), p2.getByRole("button", { name: "Thêm từ tệp" }).click()]))[0].setFiles(f);
      await add({ name: "x.html", mimeType: "text/html", buffer: Buffer.from("<p>hi</p>") });
      await p2.getByText("Đây không phải tệp").waitFor();
      await add({ name: "saved.html", mimeType: "text/html", buffer: Buffer.from(html) });
      await p2.getByText("Đã thêm từ tệp: 1").waitFor();
      assert.ok((await p2.locator(".saved-story h3").innerText()).includes(title));
      await other.close();
    },
  },
  {
    who: "Hung",
    does: "listens on the one-page day and on a story's own page",
    lang: "vi",
    width: 390,
    size: "largest",
    async steps(page, { base, context, shot, fits, assert }) {
      await context.addInitScript(`(${fakeVoice})(80)`);
      const player = page.locator(".player");
      for (const at of ["/day/vn?lang=vi", null]) {
        if (at) await page.goto(base + at);
        else await page.locator('.day-title a[href^="/s/"]').first().click();
        await page.getByRole("button", { name: "Nghe", exact: true }).click();
        await player.waitFor();
        await shot(at ? "day-player" : "story-player");
        await fits();
        await player.getByText("Đã đọc hết.").waitFor({ timeout: 60000 });
        const said = await page.evaluate(() => window.__said.map((s) => s.text).join(" "));
        assert.ok(said.length > 40, "it read the page");
        await player.getByRole("button", { name: "Đóng trình nghe" }).click();
      }
    },
  },
];
