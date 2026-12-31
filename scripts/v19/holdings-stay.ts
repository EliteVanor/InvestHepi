/**
 * V_62: what a reader holds goes into nothing that others can read. With accounts, a briefing and predictions belong to everybody who follows the
 * same list, so holdings must never reach the prompt, the prices fetched or what is stored. With one owner they do (that is the control).
 */
import assert from "node:assert/strict";
import { db, installClock, simEnv } from "../redis-sim";

installClock("2026-12-16T13:00:00Z");
simEnv();
Object.assign(process.env, { OWNER_EMAIL: "owner@example.com" });
const G = { AUTH_SECRET: "s", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "s" };
/** A ticker that is only held, a number of shares, or the weight of one that is followed too. */
const HELD = /ZBRA|1234\.5|% of portfolio/;

const sent: string[] = [];
const real = globalThis.fetch;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u);
  if (!url.includes("fake.upstash.test")) sent.push(`${url} ${typeof init?.body === "string" ? init.body : ""}`);
  return real(u, init);
}) as typeof fetch;

(async () => {
  const { withUser, OWNER } = await import("../../src/lib/context");
  const { saveHoldings } = await import("../../src/lib/portfolio");
  const { saveInterests, currentInterestSet } = await import("../../src/lib/interests");
  const { refreshInterestSet } = await import("../../src/lib/pipeline");
  const { runPrediction } = await import("../../src/lib/predictions");
  const now = new Date("2026-12-16T13:00:00Z");
  const interests = [{ id: "a", name: "Apple", query: "apple stock", tickers: ["AAPL"] }];

  const by = (list: string[], what: RegExp) => list.filter((x) => what.test(x)).length;
  const run = async (uid: string, admin: boolean) => {
    db.clear();
    sent.length = 0;
    return withUser(uid, async () => {
      await saveInterests(interests);
      await saveHoldings([{ symbol: "ZBRA", shares: 1234.5, cost: 10 }, { symbol: "AAPL", shares: 1234.5, cost: 10 }]);
      const { hash } = await currentInterestSet();
      await refreshInterestSet(interests, "en", [uid], now);
      await runPrediction({ market: "ius", phase: "pre", now, set: { hash, interests, uids: [uid], admin } });
      const prompts = sent.filter((x) => /groq|generativelanguage/.test(x));
      assert.ok(prompts.length >= 2, `the briefing and the predictions asked the AI: ${prompts.length}`);
      assert.ok(sent.some((x) => x.includes("AAPL")), "and prices of the list were fetched");
      return { asked: sent.filter((x) => HELD.test(x)).length, prompts: by(prompts, HELD), weights: by(prompts, /AAPL: \d+% of portfolio/), kept: [...db].filter(([k, v]) => !k.endsWith("portfolio") && HELD.test(v.v)).map(([k]) => k) };
    });
  };
  Object.assign(process.env, G);
  for (const [uid, admin] of [["reader-1", false], [OWNER, true]] as const) assert.deepEqual(await run(uid, admin), { asked: 0, prompts: 0, weights: 0, kept: [] }, `with accounts, ${uid}`);
  for (const k of Object.keys(G)) delete process.env[k];
  const alone = await run(OWNER, true);
  assert.ok(alone.weights >= 1 && alone.asked > alone.prompts && alone.kept.length, `one owner: the predictions know the holdings, the briefing prices them: ${JSON.stringify(alone)}`);
  console.log("HOLDINGS STAY OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
