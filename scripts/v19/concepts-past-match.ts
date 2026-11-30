/**
 * Dec 1 2026: (1) concept chips showed for terms with no card ("export controls": "not ready yet")
 * because the 10-a-day cap left them unwritten; chips are now kept only for written concepts and the
 * cap is 40. (2) "Nvidia tightens export controls" found no precedent although the library has two
 * chip-export entries: entries matched only their exact headline phrases; type triggers fix it.
 * (3) The Vietnamese explain reply was cut off at 2,500 tokens; Vietnamese gets 4,500.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

delete process.env.CONCEPTS_DAILY_LIMIT;

(async () => {
  const P = await import("../../src/lib/stories/past");
  const C = await import("../../src/lib/stories/concepts");
  const E = await import("../../src/lib/stories/explain");
  const story = (...titles: string[]) => ({ id: "s1", members: titles.map((title, i) => ({ id: `n${i}`, title })) }) as any;

  /* the story from the screenshot: English and Vietnamese wordings both reach the chip-export entries */
  const en = P.candidates(story("Nvidia tightens export controls compliance amid government scrutiny"), "us");
  assert.ok(en.some((e) => e.type === "chip_export_controls"), `en: ${en.map((e) => e.id)}`);
  const vi = P.candidates(story("Nvidia siết chặt kiểm soát xuất khẩu chip sang Trung Quốc"), "vn");
  assert.ok(vi.some((e) => e.type === "chip_export_controls"), `vi: ${vi.map((e) => e.id)}`);
  /* never more than 3; an unrelated story still gets none */
  assert.ok(en.length <= 3);
  assert.equal(P.candidates(story("Local bakery wins regional bread award"), "us").length, 0);
  /* every trigger list names a type that exists in the library */
  const types = new Set(P.PAST_EVENTS.map((e) => e.type));
  for (const t of Object.keys(P.TYPE_TRIGGERS)) assert.ok(types.has(t), `unknown type ${t}`);

  /* concepts: the cap is 40 a day, and a run keeps chips only for concepts that were written */
  assert.equal(C.conceptsDailyLimit(), 40);
  const job = readFileSync("src/lib/stories/job.ts", "utf8");
  assert.match(job, /written\.has\(conceptSlug\(t\)\)/, "fresh cards keep only written concepts");
  assert.ok(job.indexOf("writeConcepts(") < job.indexOf("saveCards(fresh)"), "concepts are written before the cards are saved");

  /* the Vietnamese reply budget */
  assert.equal(E.explainMaxTokens("en"), 2500);
  assert.equal(E.explainMaxTokens("vi"), 4500);
  /* a reply cut at the limit says so in the admin note */
  assert.match(readFileSync("src/lib/llm/openai-compat.ts", "utf8"), /finish_reason === "length"/);

  console.log("CONCEPTS-PAST-MATCH OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
