/** V_34 "Simpler words": the checks on the reply, one call per card version and language, the daily limits, a refusing model. */
import assert from "node:assert/strict";
import { promises as fs } from "fs";

process.env.VERCEL = "1";
process.env.GEMINI_API_KEY = "test";
delete process.env.GROQ_API_KEY;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.APP_PASSWORD;
process.env.SIMPLER_DAILY_LIMIT = "4";
process.env.SIMPLER_IP_DAILY_LIMIT = "3";

const asked: { system: string; user: string }[] = [];
let reply: () => string = () => JSON.stringify({ what: "The central bank cut its rate to 4.5%.", why: "Loans get cheaper." });
globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
  const body = JSON.parse(String(init?.body ?? "{}"));
  asked.push({ system: body.messages[0].content, user: body.messages[1].content });
  await new Promise((r) => setTimeout(r, 15));
  return new Response(JSON.stringify({ choices: [{ message: { content: reply() }, finish_reason: "stop" }], usage: { total_tokens: 100 } }), { status: 200 });
}) as typeof fetch;
console.error = () => {};

(async () => {
  await fs.rm(process.env.STORE_DIR || "/tmp/invest-helper", { recursive: true, force: true });
  const S = await import("../../src/lib/stories/simpler");
  const { saveCards } = await import("../../src/lib/stories/store");
  const { resetStoryPages } = await import("../../src/lib/stories/page");
  const { lockWait } = await import("../../src/lib/lock-wait");
  lockWait.pollMs = 10;

  /* ---------------- the check */
  const card = { title: "Fed cuts by 0.25 points", what: "The Fed lowered its key rate to 4.5% from 4.75%.", why: "Borrowing costs fall for 130 million households." };
  assert.deepEqual(S.checkSimpler({ what: "**The Fed** cut its rate to 4.5%.\nIt was 4.75%.", why: "Loans cost less." }, card), { what: "The Fed cut its rate to 4.5%. It was 4.75%.", why: "Loans cost less." });
  assert.equal(S.checkSimpler({ what: "The Fed cut its rate. It may fall to 3.9% soon.", why: "Loans cost less." }, card)?.what, "The Fed cut its rate.", "a number the card doesn't have goes, with its sentence");
  assert.equal(S.checkSimpler({ what: "Rates are now 3.9%.", why: "Loans cost less." }, card), null, "nothing true left");
  assert.equal(S.checkSimpler({ what: "The Fed cut its rate.", why: "" }, card), null, "the why can't vanish");
  assert.equal(S.checkSimpler({ what: "The Fed cut its rate. ".repeat(30), why: "x" }, card), null, "longer is not simpler");

  /* ---------------- the route */
  const now = new Date().toISOString();
  const full = (id: string, explainedAt = now) => ({ id, scope: "world", kind: "important", lang: "en", explainedAt, outletsAtExplain: 2, title: card.title, outlets: ["A", "B"], what: card.what, why: card.why, markets: [], world: "", past: null, concepts: [], memberIds: [], importance: 5 }) as never;
  await saveCards(["a1", "a2", "a3", "a4", "a5"].map((id) => full(id)));
  const route = await import("../../src/app/api/simpler/route");
  const post = async (qs: string, ip = "1.1.1.1") => {
    const r = await route.POST(new Request(`http://x/api/simpler?${qs}`, { method: "POST", headers: { "x-real-ip": ip } }));
    return [r.status, await r.json()] as const;
  };
  for (const bad of ["", "section=world&id=a1", "section=interests&id=a1&lang=en", "section=world&id=a/b&lang=en", "section=world&id=a1&lang=xx"]) assert.equal((await post(bad))[0], 400, bad);
  assert.deepEqual(await post("section=world&id=nope&lang=en"), [404, { error: "gone" }]);
  assert.equal(asked.length, 0);

  const two = await Promise.all([post("section=world&id=a1&lang=en"), post("section=world&id=a1&lang=en", "2.2.2.2")]);
  for (const [status, body] of two) assert.deepEqual([status, body], [200, { what: "The central bank cut its rate to 4.5%.", why: "Loans get cheaper." }]);
  assert.equal(asked.length, 1, "two readers at once: one call");
  assert.match(asked[0].system, /in English/);
  assert.deepEqual(JSON.parse(asked[0].user.slice(0, asked[0].user.lastIndexOf("}") + 1)), card, "the stored card, nothing from the page");
  await post("section=world&id=a1&lang=en", "3.3.3.3");
  assert.equal(asked.length, 1, "kept for everyone");
  await post("section=world&id=a1&lang=de", "3.3.3.3");
  assert.equal(asked.length, 2, "once per language");
  assert.match(asked[1].system, /in German/);

  // A model that keeps inventing numbers: no text, and the try counts.
  reply = () => JSON.stringify({ what: "Rates are now 3.9%.", why: "Loans cost less." });
  assert.deepEqual(await post("section=world&id=a2&lang=en", "4.4.4.4"), [502, { error: "failed" }]);
  reply = () => JSON.stringify({ what: "The rate fell.", why: "Loans cost less." });
  assert.equal((await post("section=world&id=a2&lang=en", "4.4.4.4"))[0], 200, "the next press can still work");
  const before = asked.length;
  assert.deepEqual(await post("section=world&id=a3&lang=en", "5.5.5.5"), [429, { error: "limit" }], "4 a day for the whole app, the failed one included");
  assert.equal((await post("section=world&id=a1&lang=en", "5.5.5.5"))[0], 200, "a stored text still opens");
  assert.equal(asked.length, before);

  // One address can't use up everyone's share.
  process.env.SIMPLER_DAILY_LIMIT = "50";
  for (const id of ["a3", "a4", "a5"]) assert.equal((await post(`section=world&id=${id}&lang=en`, "6.6.6.6"))[0], 200);
  assert.equal((await post("section=world&id=a5&lang=fr", "6.6.6.6"))[0], 429);

  // The card was written again: a new version, a new text.
  await saveCards([full("a1", new Date(Date.now() + 1000).toISOString())]);
  resetStoryPages();
  const n = asked.length;
  assert.equal((await post("section=world&id=a1&lang=en", "7.7.7.7"))[0], 200);
  assert.equal(asked.length, n + 1);
  console.log("SIMPLER OK");
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
