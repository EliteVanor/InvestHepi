/**
 * V_56: the price check that the tick makes for every reader. The check of one reader was tested, the pass over all of them was not: with its one
 * working line deleted, nobody got a price alert again and every test passed. A stock that is held and not followed counts, alerts that are off or a
 * reader away for over a month do not, and one reader's broken settings leave the others alone.
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";
pinClock("2026-11-16T15:00:00Z"); // Monday 10:00 New York
for (const k of ["KV_REST_API_URL", "ANTHROPIC_API_KEY", "GROQ_API_KEY", "GEMINI_API_KEY"]) delete process.env[k];

const PRICES: Record<string, [number, number]> = { NVDA: [210, 200], AMD: [180, 200], AAPL: [101, 100] };
globalThis.fetch = (async (u: string | URL | Request) => {
  const url = String(u instanceof Request ? u.url : u);
  if (!url.includes("finance.yahoo.com")) return new Response("", { status: 404 });
  const at = Math.floor(Date.now() / 1000);
  const t = Array.from({ length: 30 }, (_, i) => at - (29 - i) * 60);
  const line = ([p, prev]: [number, number]) => t.map((_, i) => prev + ((p - prev) * i) / 29);
  if (url.includes("/spark?")) {
    const syms = decodeURIComponent(url.match(/symbols=([^&]+)/)![1]).split(",");
    return Response.json(Object.fromEntries(syms.filter((s) => PRICES[s]).map((s) => [s, { timestamp: t, close: line(PRICES[s]), chartPreviousClose: PRICES[s][1] }])));
  }
  const pair = PRICES[decodeURIComponent(url.split("/chart/")[1].split("?")[0])];
  if (!pair) return new Response("", { status: 404 });
  return Response.json({ chart: { result: [{ meta: { regularMarketPrice: pair[0], chartPreviousClose: pair[1], regularMarketTime: at }, timestamp: t, indicators: { quote: [{ close: line(pair) }] } }] } });
}) as typeof fetch;

(async () => {
  const { runAlerts, alertsWindow } = await import("../../src/lib/scheduler");
  const A = await import("../../src/lib/alerts");
  const { withUser, OWNER } = await import("../../src/lib/context");
  const { saveInterests } = await import("../../src/lib/interests");
  const { saveHoldings } = await import("../../src/lib/portfolio");
  const { setJSON } = await import("../../src/lib/store");
  const seen = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  await setJSON("users", [["held", 3], ["off", 1], ["away", 31], ["quiet", 29], ["broken", 1]].map(([uid, d]) => ({ uid, email: `${uid}@example.com`, name: uid, lastSeen: seen(d as number), createdAt: seen(60) })));
  const reader = (uid: string, follows: string[], holds: string[], on = true) => withUser(uid, async () => {
    await saveInterests([{ id: "i", name: "mine", query: "mine", tickers: follows }]);
    await saveHoldings(holds.map((symbol) => ({ symbol, shares: 1, cost: 1 })));
    await A.saveAlertSettings({ ...A.DEFAULT_ALERTS, enabled: on, email: `${uid}@example.com` });
  });
  await reader(OWNER, ["NVDA"], []);
  await reader("held", ["AAPL"], ["AMD"]);
  await reader("off", ["AMD"], [], false);
  await reader("away", ["AMD"], []);
  await reader("quiet", ["AAPL"], []);
  await reader("broken", ["AMD"], []);
  await setJSON("u:broken:alerts:settings", { enabled: true, email: "broken@example.com", priceAlerts: 5 });

  const r = (await runAlerts(new Date())) as Record<string, { sent?: number; error?: string }>;
  assert.deepEqual(Object.keys(r).sort(), [OWNER, "broken", "held", "quiet"].sort(), "not the one with alerts off, not the one away for a month");
  assert.deepEqual([r[OWNER].sent, r.held.sent, r.quiet.sent], [1, 1, 0]);
  assert.ok(r.broken.error, "one reader's broken settings are an error of that reader");
  const waiting = await withUser("held", () => import("../../src/lib/store").then((s) => s.getJSON<{ symbol?: string; ticker?: string }[]>("u:held:alerts:pending")));
  assert.match(JSON.stringify(waiting), /AMD/, "the stock that is only held");

  assert.deepEqual(["2026-11-16T12:59:00Z", "2026-11-16T13:00:00Z", "2026-11-16T21:59:00Z", "2026-11-16T22:00:00Z", "2026-11-15T15:00:00Z", "2026-11-20T15:00:00Z", "2026-11-21T15:00:00Z"].map((t) => alertsWindow(new Date(t))), [false, true, true, false, false, true, false], "weekdays, 13:00 to 22:00 UTC");
  console.log("ALERT PASS OK");
})().catch((e) => (console.error(e), process.exit(1)));
