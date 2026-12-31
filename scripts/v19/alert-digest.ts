/**
 * V_24 daily alert digest (owner, Dec 19 2026: ~22 alert emails a week was too many). With `digest` on
 * (the default), price, big-move, AI-call and catalyst alerts are queued and the scheduler sends one
 * email a day at ALERT_DIGEST_AT (22:30 UTC). Covers: the digest time and when a pass is due (missed
 * evenings, retries), the queue (one big move per ticker, no repeats, cap), what a digest shows (old
 * alerts and started catalysts dropped), the end-to-end path (queued not sent, once-only rule disarmed,
 * one email, queue cleared, failure kept for retry, alerts off drops the queue, language), the
 * scheduler's pass, and digest off still sending at once. No network.
 * `npx tsx scripts/v19/alert-digest.ts`
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-11-16T15:00:00Z"); // Monday 10:00 New York
process.env.VERCEL = "1";
process.env.RESEND_API_KEY = "re_test";
process.env.APP_URL = "https://invest.example.app";
delete process.env.SMTP_URL;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.GEMINI_API_KEY;
delete process.env.GROQ_API_KEY;

const sent: { to: string[]; subject: string; html: string; text: string }[] = [];
let resendFails = false;

function yahooChart(price: number, prev: number) {
  const now = Math.floor(Date.now() / 1000);
  const ts = Array.from({ length: 30 }, (_, i) => now - (30 - i) * 60);
  const closes = ts.map((_, i) => prev + ((price - prev) * i) / 29);
  return { chart: { result: [{ meta: { regularMarketPrice: price, chartPreviousClose: prev, regularMarketTime: now, regularMarketDayHigh: price + 1, regularMarketDayLow: prev - 1 }, timestamp: ts, indicators: { quote: [{ close: closes, open: closes, high: closes, low: closes, volume: ts.map(() => 1000) }] } }] } };
}
const PRICES: Record<string, [number, number]> = { NVDA: [210, 200], AMD: [180, 200] };

globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("api.resend.com")) {
    if (resendFails) return new Response(JSON.stringify({ message: "boom" }), { status: 500 });
    sent.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify({ id: `em_${sent.length}` }), { status: 200 });
  }
  if (url.includes("query1.finance.yahoo.com")) {
    const sym = decodeURIComponent(url.split("/chart/")[1].split("?")[0]);
    const [p, pc] = PRICES[sym] ?? [100, 100];
    return new Response(JSON.stringify(yahooChart(p, pc)), { status: 200 });
  }
  return new Response("not mocked", { status: 404 });
}) as typeof fetch;

(async () => {
  const TT = await import("../../src/lib/timetable");
  const A = await import("../../src/lib/alerts");
  const S = await import("../../src/lib/scheduler");
  const { getJSON, setJSON } = await import("../../src/lib/store");
  type PendingAlert = import("../../src/lib/alerts").PendingAlert;
  const at = (iso: string) => new Date(iso);

  // ---- the digest time: 22:30 UTC, today's once passed, else yesterday's
  assert.equal(TT.ALERT_DIGEST_AT, "22:30");
  assert.equal(new Date(TT.lastDigestMark(Date.parse("2026-11-16T22:31:00Z"))).toISOString(), "2026-11-16T22:30:00.000Z");
  assert.equal(new Date(TT.lastDigestMark(Date.parse("2026-11-16T22:30:00Z"))).toISOString(), "2026-11-16T22:30:00.000Z", "exactly on time counts");
  assert.equal(new Date(TT.lastDigestMark(Date.parse("2026-11-17T09:00:00Z"))).toISOString(), "2026-11-16T22:30:00.000Z");

  // ---- when a pass is due
  assert.equal(S.digestDue(null, at("2026-11-16T15:00:00Z")), true, "never run: due (the queue is empty on a fresh install)");
  assert.equal(S.digestDue({ at: "2026-11-16T15:00:00Z" }, at("2026-11-16T22:15:00Z")), false, "not before 22:30");
  assert.equal(S.digestDue({ at: "2026-11-16T15:00:00Z" }, at("2026-11-16T22:31:00Z")), true, "due after 22:30");
  assert.equal(S.digestDue({ at: "2026-11-16T22:31:00Z" }, at("2026-11-16T23:45:00Z")), false, "once a day");
  assert.equal(S.digestDue({ at: "2026-11-15T22:31:00Z" }, at("2026-11-17T03:00:00Z")), true, "a missed evening sends at the next tick");
  assert.equal(S.digestDue({ at: "2026-11-16T22:31:00Z", failed: 1, tries: 1 }, at("2026-11-16T22:50:00Z")), false, "retry waits 30 min");
  assert.equal(S.digestDue({ at: "2026-11-16T22:31:00Z", failed: 1, tries: 1 }, at("2026-11-16T23:02:00Z")), true, "failed sends retried after 30 min");
  assert.equal(S.digestDue({ at: "2026-11-17T00:31:00Z", failed: 1, tries: 4 }, at("2026-11-17T01:05:00Z")), false, "at most 4 tries a day");

  // ---- the queue
  const ev = (key: string, kind: PendingAlert["kind"], symbol: string | undefined, iso: string, title = key): PendingAlert => ({ key, kind, symbol, title, at: iso });
  let q = A.mergePending([], [ev("move:AMD:2026-11-16:u1", "move", "AMD", "2026-11-16T15:00:00Z", "AMD +4%")]);
  q = A.mergePending(q, [ev("move:AMD:2026-11-16:u2", "move", "AMD", "2026-11-16T17:00:00Z", "AMD +8%"), ev("move:NVDA:2026-11-16:u1", "move", "NVDA", "2026-11-16T17:00:00Z")]);
  assert.deepEqual(q.map((e) => e.title), ["AMD +8%", "move:NVDA:2026-11-16:u1"], "a big move shows once per ticker, at its latest level");
  q = A.mergePending(q, [ev("move:NVDA:2026-11-16:u1", "move", "NVDA", "2026-11-16T18:00:00Z")]);
  assert.equal(q.length, 2, "the same key is never queued twice");
  const many = A.mergePending([], Array.from({ length: 70 }, (_, i) => ev(`call:${i}`, "call", `T${i}`, "2026-11-16T15:00:00Z")));
  assert.equal(many.length, 60, "the queue keeps at most 60");
  assert.equal(many[0].key, "call:10", "...the newest");

  // ---- what a digest shows
  const shown = A.digestItems(
    [
      ev("price:a:once", "price", "NVDA", "2026-11-13T15:00:00Z"), // 3 days old
      ev("cat:2026-11-16:CPI", "catalyst", undefined, "2026-11-15T22:00:00Z"), // for today, already under way
      ev("cat:2026-11-17:NVDA earnings", "catalyst", "NVDA", "2026-11-16T21:25:00Z"), // tomorrow
      ev("call:2026-11-16:AMD:SELL", "call", "AMD", "2026-11-16T16:00:00Z"),
    ],
    at("2026-11-16T22:30:00Z"),
  );
  assert.deepEqual(shown.map((e) => e.key), ["cat:2026-11-17:NVDA earnings", "call:2026-11-16:AMD:SELL"], "old alerts and started catalysts are dropped");

  // ---- end to end, digest on by default (settings saved before the digest existed have no field)
  const interests = [{ id: "i", name: "chips", query: "chips", tickers: ["NVDA", "AMD"] }];
  const old = { ...A.DEFAULT_ALERTS, enabled: true, email: "me@example.com", priceAlerts: [{ id: "p1", symbol: "NVDA", op: "above" as const, value: 205, repeat: false, active: true, createdAt: "2026-11-16T00:00:00Z" }] } as Record<string, unknown>;
  delete old.digest;
  await setJSON("alerts:settings", old);
  assert.equal((await A.loadAlertSettings()).digest, true, "old settings get the digest");

  const c1 = await A.checkPriceAlerts(interests, at("2026-11-16T15:00:00Z"));
  assert.equal(sent.length, 0, "price check queues, sends nothing");
  assert.equal(c1.queued, true);
  assert.equal(c1.sent, 3, "NVDA above 205, NVDA +5%, AMD -10% queued");
  assert.equal((await A.loadAlertSettings()).priceAlerts[0].active, false, "a once-only rule disarms when queued");
  await A.checkPriceAlerts(interests, at("2026-11-16T15:20:00Z"));
  assert.equal(((await getJSON<PendingAlert[]>("alerts:pending")) ?? []).length, 3, "the next check adds nothing new");

  const o = (ticker: string, action: string) => ({ interest: ticker, ticker, direction: "down", confidence: 60, horizon: "today", action, actionTrigger: "trigger", rationale: "", risks: "" }) as never;
  await A.predictionAlerts([o("AMD", "SELL")], [o("AMD", "HOLD")], interests, at("2026-11-16T17:00:00Z"));
  assert.equal(sent.length, 0, "AI call change queued too");
  assert.equal(((await getJSON<PendingAlert[]>("alerts:pending")) ?? []).length, 4);

  // The digest fails once: the queue is kept for the retry.
  resendFails = true;
  const f = await A.sendAlertDigest(at("2026-11-16T22:30:00Z"));
  assert.ok(f.error, "failed send reported");
  assert.equal(((await getJSON<PendingAlert[]>("alerts:pending")) ?? []).length, 4, "queue kept after a failed send");
  resendFails = false;

  const d = await A.sendAlertDigest(at("2026-11-16T23:00:00Z"));
  assert.equal(d.sent, 4);
  assert.equal(sent.length, 1, "one email for the day");
  const mail = sent[0];
  assert.equal(mail.to[0], "me@example.com");
  assert.ok(mail.subject.startsWith("Today's alerts (4): "), mail.subject);
  for (const s of ["Price alerts", "Big moves", "AI call changes", "NVDA rose above 205.00", "Hold → Sell", "10:00", "12:00", "New York", "https://invest.example.app"]) assert.ok(mail.html.includes(s), `digest html has ${s}`);
  assert.ok(mail.html.indexOf("Price alerts") < mail.html.indexOf("Big moves") && mail.html.indexOf("Big moves") < mail.html.indexOf("AI call changes"), "grouped in a fixed order");
  assert.ok(mail.text.includes("• 10:00") || mail.text.includes("• 10:00 AM"), `plain text lists times (${mail.text.split("\n")[1]})`);
  assert.equal(await getJSON("alerts:pending"), null, "queue cleared");
  assert.deepEqual(await A.sendAlertDigest(at("2026-11-16T23:30:00Z")), { skipped: "nothing queued" });
  const log = await A.loadAlertLog();
  assert.ok(log.length >= 4 && log[0].ok, "the digest's alerts are in the log");

  // The scheduler's pass sends each user's digest.
  await A.predictionAlerts([o("NVDA", "SELL")], [o("NVDA", "BUY")], interests, at("2026-11-17T17:00:00Z"));
  const run = await S.runDigests(at("2026-11-17T22:31:00Z"));
  assert.equal(Object.values(run).filter((r) => r.sent).length, 1, "runDigests sends the owner's digest");
  assert.equal(sent.length, 2);

  // Language and time zone follow the reader's settings.
  await setJSON("settings", { briefingLanguage: "vi", timeZone: "America/Vancouver" });
  await A.predictionAlerts([o("AMD", "BUY")], [o("AMD", "SELL")], interests, at("2026-11-18T17:00:00Z"));
  await A.sendAlertDigest(at("2026-11-18T22:30:00Z"));
  assert.ok(sent[2].subject.startsWith("Cảnh báo hôm nay (1): "), sent[2].subject);
  assert.ok(sent[2].html.includes(">10:00<"), "times in the reader's zone (17:00 UTC = 10:00 Vancouver, UTC-7 all year since Nov 2026)");
  await setJSON("settings", {});

  // Alerts switched off: the queue is dropped, nothing sent later.
  await A.predictionAlerts([o("AMD", "SELL")], [o("AMD", "BUY")], interests, at("2026-11-19T17:00:00Z"));
  await A.saveAlertSettings({ ...(await A.loadAlertSettings()), enabled: false });
  assert.deepEqual(await A.sendAlertDigest(at("2026-11-19T22:30:00Z")), { skipped: "alerts disabled" });
  assert.equal(await getJSON("alerts:pending"), null, "queue dropped when alerts are off");
  assert.equal(sent.length, 3);

  // Digest off: each check sends at once, as before.
  await A.saveAlertSettings({ ...(await A.loadAlertSettings()), enabled: true, digest: false });
  await A.predictionAlerts([o("AMD", "BUY")], [o("AMD", "SELL")], interests, at("2026-11-20T17:00:00Z"));
  assert.equal(sent.length, 4, "digest off: sent at once");
  assert.equal(await getJSON("alerts:pending"), null, "and not queued");

  // V_56: the tick notes a failed evening, so that it is tried again half an hour later, and not after that.
  await A.saveAlertSettings({ ...(await A.loadAlertSettings()), digest: true });
  await setJSON("sched:digest", { at: "2026-11-19T22:30:00Z" });
  await A.predictionAlerts([o("AMD", "SELL")], [o("AMD", "BUY")], interests, at("2026-11-20T18:00:00Z"));
  const evening = async (time: string) => (await S.runTick({ now: () => at(`2026-11-20T${time}Z`), sleep: async () => {} }), (await getJSON<{ failed?: number; tries: number }>("sched:digest"))!);
  resendFails = true;
  const first = await evening("22:31:00");
  assert.deepEqual([first.failed, first.tries, sent.length], [1, 1, 4]);
  resendFails = false;
  await evening("22:46:00");
  assert.equal(sent.length, 4, "not yet");
  const second = await evening("23:02:00");
  assert.deepEqual([second.failed, second.tries, sent.length], [undefined, 2, 5]);
  await evening("23:40:00");
  assert.equal(sent.length, 5, "sent once");

  console.log("ALERT DIGEST OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
