/**
 * V_56: what a prediction run keeps from the model's reply, and the day each call is graded on. A weekly call given the daily call's grading day
 * passed every other test, and so did a reply with the same call twice. The week is Thanksgiving's, so "the 5th trading day" is not "Friday".
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";
pinClock("2026-11-23T12:31:00Z"); // Monday 07:31 New York

for (const k of ["ANTHROPIC_API_KEY", "GEMINI_API_KEY", "LLM_PROVIDER", "KV_REST_API_URL"]) delete process.env[k];
process.env.GROQ_API_KEY = "g";

// Twenty sessions up to Friday Nov 20, swinging 1% a day.
const upTo = (last: string) => Array.from({ length: 33 }, (_, i) => new Date(Date.parse(`${last}T15:00:00Z`) - (32 - i) * 86_400_000)).filter((d) => d.getUTCDay() % 6).map((d) => d.toISOString().slice(0, 10));
let days = upTo("2026-11-20");
const call = (ticker: string, horizon: string, more: object = {}) => ({ interest: "x", ticker, direction: "up", confidence: 60, horizon, action: "BUY", action_trigger: "t", rationale: "r", risks: "k", ...more });
let reply: object[] = [];
/** Translations: how many were asked for, and whether the model answers. */
let translated = 0;
let deaf = false;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("/spark?") && !url.includes("range=1d")) {
    const syms = decodeURIComponent(url.match(/symbols=([^&]+)/)![1]).split(",");
    return Response.json(Object.fromEntries(syms.map((s) => [s, { timestamp: days.map((d) => Date.parse(`${d}T15:00:00Z`) / 1000), close: days.map((_, i) => 100 + (i % 2)) }])));
  }
  if (url.includes("finnhub.io")) return Response.json({ c: 102, pc: 100, o: 101, h: 102, l: 100, t: Date.parse("2026-11-23T17:04:00Z") / 1000 });
  if (url.includes("api.groq.com")) {
    const [system, user] = (JSON.parse(String(init?.body)).messages as { content: string }[]).map((m) => m.content);
    if (!system.startsWith("You translate")) return Response.json({ choices: [{ message: { content: JSON.stringify({ calls: reply }) } }], usage: { total_tokens: 3000 } });
    translated++;
    return deaf ? new Response("{}", { status: 400 }) : Response.json({ choices: [{ message: { content: JSON.stringify((JSON.parse(user) as string[]).map((s) => `vi:${s}`)) } }], usage: { total_tokens: 100 } });
  }
  return new Response("", { status: 404 });
}) as typeof fetch;

(async () => {
  assert.equal(days.at(-1), "2026-11-20");
  const { runPrediction } = await import("../../src/lib/predictions");
  const { getJSON, setJSON } = await import("../../src/lib/store");
  const { loadCalls } = await import("../../src/lib/track");
  type Set = import("../../src/lib/predictions-view").PredictionSet;
  const pred = async () => (await getJSON<Set>("pred:us"))!;
  const now = new Date();
  await setJSON("news:us", { at: now.toISOString(), errors: [], items: [{ id: "h", title: "Nvidia beats estimates", link: "https://n/1", source: "Reuters", publishedAt: "2026-11-23T11:00:00.000Z" }] });

  reply = [
    call("^gspc", "today"),
    call("^GSPC", "today", { direction: "down", action: "SELL", confidence: 90 }), // the same call again, saying the opposite
    call("^GSPC", "this week", { confidence: 140 }),
    call("^DJI", "today", { confidence: -5 }),
    call("^FTSE", "today"), // another market's
  ];
  const pre = await runPrediction({ market: "us", phase: "pre", now });
  assert.deepEqual([pre.ok, pre.n], [true, 3], pre.note);
  const set = await pred();
  assert.deepEqual(set.daily!.items.map((o) => [o.ticker, o.direction, o.gradeDate, o.gradesAt]), [["^GSPC", "up", "2026-11-23", "2026-11-23T21:00:00.000Z"], ["^DJI", "up", "2026-11-23", "2026-11-23T21:00:00.000Z"]], "the first of two calls on one index, graded at tonight's close; no other market's index");
  assert.deepEqual(set.weekly!.items.map((o) => [o.ticker, o.gradeDate, o.gradesAt]), [["^GSPC", "2026-11-30", "2026-11-30T21:00:00.000Z"]], "a weekly call: Mon, Tue, Wed, Fri, Mon (no session on Thanksgiving)");
  assert.equal(set.weekly!.endDate, "2026-11-30", "the card says the same day");
  assert.deepEqual([...set.daily!.items, ...set.weekly!.items].map((o) => o.aiConfidence), [60, 0, 100], "confidence stays between 0 and 100");
  // The record holds the same days as the card.
  const calls = await loadCalls("calls:us");
  assert.deepEqual(calls.map((c) => [c.id, c.endDate]).sort(), [["2026-11-23:^DJI:d", undefined], ["2026-11-23:^GSPC:d", undefined], ["2026-11-23:^GSPC:w", "2026-11-30"]]);

  /* ---- a later run without weekly calls keeps this week's; a run without the latest close keeps both and says why */
  reply = [call("^GSPC", "today", { direction: "down", action: "WAIT" })];
  await runPrediction({ market: "us", phase: "pre", now: new Date(now.getTime() + 5 * 60_000) });
  let after = await pred();
  assert.deepEqual([after.daily!.items.map((o) => o.direction), after.weekly!.items[0].gradeDate], [["down"], "2026-11-30"]);
  const late = await runPrediction({ market: "us", phase: "pre", now: new Date("2026-11-24T12:31:00Z") }); // Monday's close is missing
  assert.equal(late.ok, false);
  after = await pred();
  assert.deepEqual([after.unavailable?.gaps[0], after.daily!.items.length, after.weekly!.items.length], [{ symbol: "^GSPC", kind: "close", date: "2026-11-23" }, 1, 1]);

  /* ---- translated once per version; after a failure nobody pays again for ten minutes, and the calls are shown as written */
  const { translatePredictions, loadPredictions, predictionsAsText } = await import("../../src/lib/predictions");
  const read = async () => (await translatePredictions("us", "vi", async () => ++spent > 0)).map((x) => x.daily!.items[0].rationale);
  let spent = 0;
  deaf = true;
  await assert.rejects(read());
  const tries = translated;
  const real = Date.now;
  Date.now = () => real() + 9 * 60_000;
  assert.deepEqual([await read(), translated, spent], [["r"], tries, 1]);
  deaf = false;
  Date.now = () => real() + 11 * 60_000;
  assert.deepEqual([await read(), spent], [["vi:r"], 2]);
  const paid = translated;
  assert.deepEqual([await read(), translated, spent], [["vi:r"], paid, 2], "kept");
  assert.equal((await loadPredictions("us", "vi"))[0].daily!.items[0].rationale, "vi:r");
  Date.now = real;
  assert.match(predictionsAsText(await loadPredictions("us")), /\(\^GSPC\), today 2026-11-23, made before market .*\n.*\(\^GSPC\), this week to 2026-11-30, made before market/);

  /* ---- an interest set's run goes to its own place, and tells everyone who follows the set when a call changed */
  const { withUser } = await import("../../src/lib/context");
  const A = await import("../../src/lib/alerts");
  await withUser("ann", () => A.saveAlertSettings({ ...A.DEFAULT_ALERTS, enabled: true, email: "ann@example.com" }));
  const mine = { hash: "h1", uids: ["ann"], admin: true, interests: [{ id: "s", name: "Market", query: "", tickers: ["^GSPC"] }] };
  const run = (action: string, direction: string) => ((reply = [call("^GSPC", "today", { action, direction })]), runPrediction({ market: "ius", phase: "pre", now, set: mine } as Parameters<typeof runPrediction>[0]));
  assert.ok((await run("BUY", "up")).ok);
  assert.ok((await run("SELL", "down")).ok);
  assert.equal((await getJSON<Set>("pred:ib:h1:us"))!.daily!.items[0].action, "SELL");
  assert.match(JSON.stringify(await getJSON("u:ann:alerts:pending")), /\^GSPC/, "from Buy to Sell");
  assert.deepEqual(await runPrediction({ market: "ius", phase: "pre", now, set: { ...mine, interests: [] } } as Parameters<typeof runPrediction>[0]), { ok: true, note: "nothing to predict" });

  /* ---- mid-day: a call starts from the price now, or from the same move of the fund that follows the index. No weekly call, and none on a market whose price now is unknown */
  const noon = new Date("2026-11-23T17:05:00Z");
  Date.now = () => noon.getTime();
  reply = [call("^GSPC", "today"), call("^GSPC", "this week"), call("^DJI", "today")];
  const blind = await runPrediction({ market: "us", phase: "mid", now: noon });
  assert.deepEqual([blind.ok, (await pred()).unavailable?.gaps[0].kind], [false, "live"], "no price from this session: no AI is asked");
  process.env.FINNHUB_API_KEY = "f";
  (await import("../../src/lib/chart")).clearPriceCaches();
  (await import("../../src/lib/quote")).clearQuoteCaches();
  const mid = await runPrediction({ market: "us", phase: "mid", now: noon });
  assert.ok(mid.ok, mid.note);
  after = await pred();
  assert.deepEqual([after.daily!.phase, after.daily!.items.map((o) => o.ticker), after.weekly!.items[0].madeAt!.slice(0, 13)], ["mid", ["^GSPC", "^DJI"], "2026-11-23T12"], "this week's call is still the morning's");
  const midCalls = (await loadCalls("calls:us")).filter((c) => c.phase === "mid");
  assert.deepEqual(midCalls.map((c) => [c.id, c.baseChg]).sort(), [["2026-11-23:^DJI:m", 2], ["2026-11-23:^GSPC:m", 2]], "measured from the fund's move since the last close");
  assert.match((await getJSON<{ data: string }>("pred:us:input:mid"))!.data, /\^GSPC[^\n]*NOW \(\+2\.0% today, from the SPY ETF's move, at 12:0\d\)/);

  /* ---- Dec 24: London trades until 12:30, Frankfurt is shut. No call for a market that has no close today */
  const eve = new Date("2026-12-24T06:31:00Z");
  Date.now = () => eve.getTime();
  days = upTo("2026-12-23");
  (await import("../../src/lib/chart")).clearPriceCaches();
  (await import("../../src/lib/quote")).clearQuoteCaches();
  reply = ["^STOXX50E", "^GDAXI", "^FTSE", "^FCHI"].map((x) => call(x, "today"));
  await setJSON("news:world", { at: eve.toISOString(), errors: [], items: [{ id: "e", title: "FTSE 100, DAX and CAC 40 end the year higher", link: "https://n/2", source: "Reuters", publishedAt: "2026-12-24T05:00:00.000Z" }] });
  const eu = await runPrediction({ market: "eu", phase: "pre", now: eve });
  const { tradesToday } = await import("../../src/lib/markets");
  assert.deepEqual([tradesToday("^GDAXI", eve), tradesToday("^FTSE", eve)], [false, true]);
  const euro = (await getJSON<Set>("pred:world:eu"))!.daily!.items.map((o) => o.ticker);
  assert.ok(eu.ok && euro.includes("^FTSE") && !euro.includes("^GDAXI"), `${eu.note}: ${euro}`);
  Date.now = real;
  console.log("PREDICTION RULES OK");
})().catch((e) => (console.error(e), process.exit(1)));
