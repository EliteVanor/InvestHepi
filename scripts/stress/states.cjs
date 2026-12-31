/**
 * V_41: every page in every state it can meet.
 *   NODE_PATH=$(npm root -g) node scripts/stress/states.cjs normal=http://localhost:3112 db=http://localhost:3113 ai=http://localhost:3115
 *   ... sweep=http://localhost:3112    every page in 8 languages, 320 px dark in the largest text and 1440 px light
 *   ... slow=http://localhost:3112     a phone four times slower on a slow network: when words appear, when a tap answers, how long the page is blocked.
 *                                      With E2E_FAKE_AUTH=1 on the server also the first visit of somebody signed in (V_58: the page moved by 0.39, and nobody had looked)
 * "offline" runs by itself after "normal": each page is opened once, then again without a network. "normal" is a server with accounts (AUTH_* set): only there is the front page kept.
 * Fails on a script error, a page wider than the screen, a word key on the screen, an empty page, something still loading after 12 s.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");
const runs = Object.fromEntries(process.argv.slice(2).map((a) => a.split("=")));
for (const u of Object.values(runs)) if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(u)) throw new Error("local builds only");
const PAGES = ["/", "/start", "/safe", "/how", "/learn", "/learn/etf", "/long", "/today", "/week", "/corrections", "/outlets", "/outlets?o=Reuters", "/search", "/search#q=oil", `/day/${new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10)}`, "/stock/PNJ.VN", "/stock/NVDA?with=AAPL", "/day/world", "/day/vn", "/tell/vn/pnj", "/tell/world/today?to=class", "/s/vn/none", "/s/world/oil", "/s/world/oil-d", "/install", "/about", "/privacy", "/terms", "/no-such-page"];
/** Pages the app promises to keep (public/sw.js). */
const KEPT = ["/", "/start", "/safe", "/how", "/learn", "/learn/etf", "/long", "/today", "/week", "/search", "/day/world"];
const KEYS = new Set(["en", "en-more"].flatMap((f) => [...fs.readFileSync(path.join(__dirname, `../../src/lib/i18n/${f}.ts`), "utf8").matchAll(/^\s*"([a-z]\w*\.[\w.]+)":/gm)].map((m) => m[1])));
const LANGS = ["en", "vi", "ja", "ko", "zh", "de", "fr", "es"];
const bad = [];
const at = (u, lang) => (lang === "en" ? u : u.replace(/(#.*)?$/, (h) => `${u.includes("?") ? "&" : "?"}lang=${lang}${h}`));
async function look(p, name, errors) {
  // A page opened without a language moves once to the one the reader chose (chosen-lang.ts).
  const state = () => read().catch(async () => (await p.waitForTimeout(700), read()));
  const read = () => p.evaluate(() => ({ words: document.body.innerText.trim(), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, busy: [...document.querySelectorAll('[aria-busy="true"], [class*="skeleton"], [class*="shimmer"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => String(e.className).slice(0, 40)) }));
  let s = await state();
  for (let i = 0; i < 24 && (s.busy.length || s.words.length < 40); i++) {
    await p.waitForTimeout(500);
    s = await state();
  }
  const say = (x) => bad.push(`${name}: ${x}`);
  if (s.busy.length) say(`still loading after 12 s: ${s.busy[0]}`);
  if (s.words.length < 30) say(`almost empty: "${s.words}"`);
  if (s.wide > 0) say(`${s.wide} px too wide`);
  const raw = (s.words.match(/[a-z]\w*\.[\w.]+/g) ?? []).filter((w) => KEYS.has(w));
  if (raw.length) say(`word keys on the screen: ${raw.slice(0, 3)}`);
  if (/\b(undefined|NaN|\[object)\b/.test(s.words)) say("undefined, NaN or [object on the screen");
  if (errors.length) say(`script error: ${errors[0].slice(0, 160)}`);
  errors.length = 0;
  return s.words;
}
(async () => {
  for (const k of ["normal", "sweep", "slow"]) if (runs[k]) await require("../walks/seeded.cjs").seeded(runs[k]);
  const b = await chromium.launch();
  const local = (c) => c.route((u) => /^https?:$/.test(u.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname), (r) => r.abort());
  for (const kind of ["normal", "db", "ai"]) {
    if (!runs[kind]) continue;
    // "The AI refuses" must be looked at with the briefing that a failed run leaves behind: an empty store only shows "on its way" (V_46).
    if (kind === "ai") for (const sec of ["world", "vn"]) if (!(await (await fetch(`${runs.ai}/api/digest?section=${sec}&lang=en`)).json()).digest) bad.push(`ai: no ${sec} briefing. First: STORE_DIR=<its store> GROQ_API_KEY=not-a-key npm run refresh -- ${sec}`);
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, locale: "en-US" });
    await local(c);
    for (const path of PAGES) {
      const p = await c.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const res = await p.goto(runs[kind] + path);
      const words = await look(p, `${kind} ${path}`, errors);
      console.log(`${kind.padEnd(7)} ${String(res.status())} ${path.padEnd(22)} ${String(words.length).padStart(6)} letters`);
      if (process.env.STATE_SHOTS) await p.screenshot({ path: `${process.env.STATE_SHOTS}/${kind}${path.replace(/\W+/g, "-")}.png` });
      if (kind === "normal" && KEPT.includes(path)) {
        for (let i = 0; i < 60; i++) {
          if (await p.evaluate(async () => { for (const n of ["ih-read-1", "ih-page-1"]) if ((await (await caches.open(n)).keys()).some((k) => new URL(k.url).pathname === location.pathname)) return !!navigator.serviceWorker.controller; return false; }).catch(() => false)) break;
          await p.waitForTimeout(250);
        }
        await p.waitForTimeout(1500); // its files
        await c.setOffline(true);
        await p.reload().catch((e) => errors.push(e.message));
        const off = await look(p, `offline ${path}`, errors);
        console.log(`offline     ${path.padEnd(22)} ${String(off.length).padStart(6)} letters`);
        if (process.env.STATE_SHOTS) await p.screenshot({ path: `${process.env.STATE_SHOTS}/offline${path.replace(/\W+/g, "-")}.png` });
        await c.setOffline(false);
      }
      await p.close();
    }
    await c.close();
  }
  if (runs.sweep) {
    let n = 0;
    for (const lang of LANGS)
      for (const o of [{ width: 320, dark: true, size: "largest" }, { width: 1440, dark: false }]) {
        const c = await b.newContext({ viewport: { width: o.width, height: 800 }, colorScheme: o.dark ? "dark" : "light", locale: lang });
        await local(c);
        await c.addInitScript((x) => { localStorage.setItem("ih-lang", JSON.stringify(x.lang)); if (x.size) localStorage.setItem("ih-size", JSON.stringify(x.size)); }, { lang, size: o.size });
        for (const path of PAGES) {
          const p = await c.newPage();
          const errors = [];
          p.on("pageerror", (e) => errors.push(e.message));
          await p.goto(at(runs.sweep + path, lang));
          await look(p, `${lang} ${o.width} ${path}`, errors);
          n++;
          await p.close();
        }
        await c.close();
      }
    console.log(`sweep: ${n} views`);
  }
  if (runs.slow) {
    const as = { "x-test-user": `slow${Date.now()}@example.com` };
    const signs = !!(await (await fetch(`${runs.slow}/api/me`, { headers: as })).json()).user;
    if (!signs) console.log("slow: nobody can sign in here (E2E_FAKE_AUTH=1), so that visit is left out");
    const visits = [...["/", "/long", "/today", "/stock/NVDA", "/learn"].map((path) => ({ path })), ...(signs ? [{ path: "/", who: " signed in" }] : [])];
    const tries = new Map();
    for (const visit of visits) {
      const { path, who = "" } = visit;
      const c = await b.newContext({ ...devices["Pixel 5"], locale: "en-US", ...(who && { extraHTTPHeaders: as }) });
      await local(c);
      const p = await c.newPage();
      const cdp = await c.newCDPSession(p);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      // Lighthouse's slow 4G: 150 ms there and back, 1.6 Mbit/s.
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
      await p.addInitScript(() => {
        window.__v = { long: 0, shift: 0 };
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.long += Math.max(0, e.duration - 50)))).observe({ type: "longtask", buffered: true });
        new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__v.shift += e.value))).observe({ type: "layout-shift", buffered: true });
      });
      await p.goto(runs.slow + path);
      await p.waitForTimeout(6000);
      const v = await p.evaluate(() => ({ ...window.__v, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
      // A tap that changes the screen: from the finger to the next picture.
      const tap = await p.evaluate(async () => {
        const e = [...document.querySelectorAll("main button, .page button, summary")].find((x) => x.getBoundingClientRect().height > 0 && !x.disabled);
        if (!e) return null;
        const t = performance.now();
        e.click();
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
        return performance.now() - t;
      });
      const n = (tries.get(visit) ?? 0) + 1;
      tries.set(visit, n);
      console.log(`slow ${(path + who).padEnd(14)} first words ${Math.round(v.fcp)} ms, largest ${Math.round(v.lcp)} ms, blocked ${Math.round(v.long)} ms, shift ${v.shift.toFixed(3)}, tap ${tap == null ? "-" : Math.round(tap)} ms`);
      if (v.lcp > 4000) bad.push(`slow ${path}${who}: largest at ${Math.round(v.lcp)} ms`);
      if (v.shift > 0.1) bad.push(`slow ${path}${who}: layout moves by ${v.shift.toFixed(3)}`);
      if (tap > 500) bad.push(`slow ${path}${who}: a tap takes ${Math.round(tap)} ms`);
      // A busy machine only ever adds to this one, so the best of three counts (V_58: 620 to 790 ms before, 90 to 370 after).
      if (v.long > 400) n < 3 ? visits.push(visit) : bad.push(`slow ${path}${who}: blocked for ${Math.round(v.long)} ms, three times`);
      await c.close();
    }
  }
  console.log(`${bad.length} problems`);
  for (const x of new Set(bad)) console.log("  BAD", x);
  await b.close();
  process.exit(bad.length ? 1 : 0);
})();
