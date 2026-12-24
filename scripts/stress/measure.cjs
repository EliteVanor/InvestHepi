/**
 * V_46: what the front page costs on an old phone and a weak network. Three runs, the middle one is told.
 *   NODE_PATH=$(npm root -g) node scripts/stress/measure.cjs http://localhost:3112 [vi] [vn]
 * SAVER=1 measures "Save data".
 * A processor four times slower, slow 4G (150 ms, 1.6 Mbit/s). First words, first story, the largest part, how long the page is
 * blocked, a tap, bytes by kind, what one quiet minute asks for, and memory after ten tab changes.
 */
const { chromium, devices } = require("playwright");
const { gzipSync } = require("node:zlib");
const [base = "http://localhost:3112", lang = "vi", tab = "vn"] = process.argv.slice(2);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(base)) throw new Error("local builds only");
const RUNS = Number(process.env.RUNS ?? 3);
const kb = (n) => Math.round(n / 100) / 10;

async function once(b, last) {
  const c = await b.newContext({ ...devices["Pixel 5"], locale: lang, timezoneId: "Asia/Ho_Chi_Minh" });
  // Other hosts are shut off by the launch argument: c.route would switch off the browser cache, and with it every 304.
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send("Network.enable");
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 });
  const asked = new Map();
  const got = [];
  cdp.on("Network.responseReceived", (e) => asked.set(e.requestId, { url: e.response.url, type: e.type }));
  cdp.on("Network.loadingFinished", async (e) => {
    if (!asked.has(e.requestId)) return;
    const g = { ...asked.get(e.requestId), bytes: e.encodedDataLength, at: Date.now() };
    got.push(g);
    // `next start` sends the replies of the API as they are; the real site compresses them. So their compressed size is what counts here.
    if (g.type !== "Fetch") return;
    const body = await cdp.send("Network.getResponseBody", { requestId: e.requestId }).catch(() => null);
    if (body) g.bytes = Math.min(g.bytes, gzipSync(body.body).length + 300);
  });
  await p.addInitScript(([l, t, saver]) => {
    if (saver) localStorage.setItem("ih-saver", JSON.stringify("on"));
    if (!localStorage.getItem("ih-lang")) (localStorage.setItem("ih-lang", JSON.stringify(l)), localStorage.setItem("ih-tab", t));
    window.__v = { long: 0, shift: 0, most: 0, story: null };
    new PerformanceObserver((x) => x.getEntries().forEach((e) => (window.__v.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((x) => x.getEntries().forEach((e) => ((window.__v.long += Math.max(0, e.duration - 50)), (window.__v.most = Math.max(window.__v.most, e.duration))))).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((x) => x.getEntries().forEach((e) => !e.hadRecentInput && (window.__v.shift += e.value))).observe({ type: "layout-shift", buffered: true });
    const look = () => {
      const s = document.querySelector("article.story h3, article.story h2");
      if (s && s.getBoundingClientRect().height > 0 && !document.documentElement.hasAttribute("data-words")) window.__v.story = performance.now();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, [lang, tab, !!process.env.SAVER]);
  const start = Date.now();
  await p.goto(base);
  await p.waitForTimeout(9000);
  const v = await p.evaluate(() => ({ ...window.__v, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
  const first = got.filter((g) => g.at < start + 9500);
  const by = {};
  for (const g of first) by[g.type] = (by[g.type] ?? 0) + g.bytes;
  const heap = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));
    return { heap: m.JSHeapUsedSize, nodes: m.Nodes, listeners: m.JSEventListeners };
  };
  const before = await heap();
  const out = { ...v, bytes: first.reduce((a, g) => a + g.bytes, 0), requests: first.length, by, before };
  // Ten tab changes: from the finger to the first story of the other tab.
  const names = await p.evaluate(() => [...document.querySelectorAll('.tabbar button, [role="tablist"] button, nav button')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim()));
  const taps = [];
  for (let i = 0; i < 10; i++) {
    taps.push(await p.evaluate(async (i) => {
      const bar = [...document.querySelectorAll('.tabbar button, [role="tablist"] button, nav button')].filter((e) => e.getBoundingClientRect().height > 0);
      const to = bar[1 + (i % Math.min(3, bar.length - 1))];
      const t = performance.now();
      to.click();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      return performance.now() - t;
    }, i));
    await p.waitForTimeout(2500);
  }
  out.taps = taps.sort((a, z) => a - z);
  out.after = await heap();
  out.tabs = names;
  if (last) {
    const from = Date.now();
    await p.waitForTimeout(60_000);
    const quiet = got.filter((g) => g.at >= from);
    out.quiet = { bytes: quiet.reduce((a, g) => a + g.bytes, 0), list: quiet.map((g) => `${new URL(g.url).pathname}${new URL(g.url).search}`.slice(0, 70)) };
    out.biggest = first.sort((a, z) => z.bytes - a.bytes).slice(0, 14).map((g) => `${kb(g.bytes)} ${new URL(g.url).pathname.replace("/_next/static/", "")}${new URL(g.url).search.slice(0, 40)}`);
  }
  await c.close();
  return out;
}
(async () => {
  const b = await chromium.launch({ args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] });
  const all = [];
  for (let i = 0; i < RUNS; i++) all.push(await once(b, i === RUNS - 1));
  const mid = (f) => all.map(f).sort((a, z) => a - z)[all.length >> 1];
  const ms = (f) => `${Math.round(mid(f))} ms`;
  console.log(`${lang} ${tab}: first words ${ms((x) => x.fcp)}, first story ${ms((x) => x.story ?? 9e3)}, largest ${ms((x) => x.lcp)}, blocked ${ms((x) => x.long)} (longest ${ms((x) => x.most)}), shift ${mid((x) => x.shift).toFixed(3)}`);
  console.log(`first 9 seconds: ${kb(mid((x) => x.bytes))} kB in ${mid((x) => x.requests)} requests:`, Object.entries(all.at(-1).by).map(([k, n]) => `${k} ${kb(n)}`).join(", "));
  console.log(`tab change: ${ms((x) => x.taps[5])} in the middle, ${ms((x) => x.taps[9])} the slowest`);
  console.log(`memory ${kb(mid((x) => x.before.heap) / 1000)} MB, after ten tab changes ${kb(mid((x) => x.after.heap) / 1000)} MB; elements ${mid((x) => x.before.nodes)} and ${mid((x) => x.after.nodes)}; listeners ${mid((x) => x.before.listeners)} and ${mid((x) => x.after.listeners)}`);
  const q = all.at(-1);
  console.log(`one quiet minute: ${kb(q.quiet.bytes)} kB in ${q.quiet.list.length} requests\n  ${q.quiet.list.join("\n  ")}`);
  console.log(`largest files:\n  ${q.biggest.join("\n  ")}`);
  if (process.env.TABS) console.log(q.tabs);
  await b.close();
})();
