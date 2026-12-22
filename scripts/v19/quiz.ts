/** V_31: the quick check's questions come from the cards only, are answerable, and stay the same for a briefing. */
import assert from "node:assert/strict";
import { buildQuiz, hideTerm, termQuestions } from "../../src/lib/stories/quiz";
import type { StoryCard } from "../../src/lib/stories/types";
import { TERMS } from "../../src/lib/terms/all";
import { TERM_IDS, termMeta } from "../../src/lib/terms/ids";

const card = (n: number, o: Partial<StoryCard> = {}): StoryCard =>
  ({
    id: `s${n}`, title: `Story ${n}`, kind: "important", what: `Thing ${n} happened.`, why: `Reason ${n}: it changes what people pay for fuel and food this winter.`,
    markets: [], concepts: [], outlets: ["A"], explainedAt: "2026-12-21T01:00:00Z", ...o,
  }) as unknown as StoryCard;
const market = (symbol: string, direction: "up" | "down" | "flat") => ({ symbol, direction, text: `${symbol} moves because of this.`, changePct: 1.2 }) as StoryCard["markets"][number];
const five = [
  card(1, { markets: [market("CL=F", "up")], concepts: ["OPEC", "supply shock"] }),
  card(2, { concepts: ["bond yield"] }),
  card(3, { markets: [market("^GSPC", "down")] }),
  card(4, { concepts: ["export control"] }),
  card(5),
];

const q = buildQuiz(five, "2026-12-21T01:00:00Z");
assert.deepEqual(q.map((x) => x.kind), ["market", "why", "concept"]);
assert.deepEqual(buildQuiz(five, "2026-12-21T01:00:00Z"), q, "the same briefing asks the same questions");
assert.equal(new Set(q.map((x) => x.cardId)).size, 3, "three different stories");

/** Every question's answer is the card's own fact, and its options are different from each other. */
const check = (cards: StoryCard[], list: ReturnType<typeof buildQuiz>) => {
  for (const x of list) {
    const c = cards.find((s) => s.id === x.cardId)!;
    if (x.kind === "market") assert.ok(c.markets.some((m) => m.symbol === x.symbol && m.direction === x.answer && m.text === x.text));
    else {
      assert.equal(x.options.length, 3);
      assert.equal(new Set(x.options).size, 3);
      if (x.kind === "why") assert.ok(x.why === c.why && x.options[x.answer] === c.title);
      else assert.ok(c.concepts.includes(x.options[x.answer]));
    }
  }
};
const places = new Set<number>();
for (let i = 0; i < 60; i++) {
  const list = buildQuiz(five, `seed-${i}`);
  check(five, list);
  const why = list.find((x) => x.kind === "why");
  if (why?.kind === "why") places.add(why.answer);
}
assert.deepEqual([...places].sort(), [0, 1, 2], "the right answer is not always in the same place");

// No terms: a third story question instead. No market lines: two "why" questions carry it.
const noTerms = five.map((c) => ({ ...c, concepts: [] }));
assert.deepEqual(buildQuiz(noTerms, "x").map((x) => x.kind), ["market", "why", "why"]);
const plain = noTerms.map((c) => ({ ...c, markets: [] }));
assert.deepEqual(buildQuiz(plain, "x").map((x) => x.kind), ["why", "why", "why"]);
// Too little to ask about: no quick check at all.
assert.deepEqual(buildQuiz(five.slice(0, 2), "x"), []);
assert.deepEqual(buildQuiz(plain.map((c) => ({ ...c, why: "Not clear from the reports." })), "x"), []);
assert.deepEqual(buildQuiz(plain.map((c, i) => (i ? { ...c, why: "Not clear." } : { ...c, concepts: ["a", "b", "c"] })), "x"), [], "one story question is not enough");
// Without the term question (its text failed to load) two are left.
assert.equal(q.filter((x) => x.kind !== "concept").length, 2);

assert.equal(hideTerm("A bond yield is what a Bond Yield pays.", ["bond yield"]), "A ____ is what a ____ pays.");
assert.equal(hideTerm("Lợi suất trái phiếu (bond yield) là...", ["Lợi suất trái phiếu", "bond yield"]), "____ (____) là...");
assert.equal(hideTerm("P/E (x)", ["P/E (x)", " "]), "____");
// V_34: a word that comes back: its own explanation without its name, and three names of the same theme.
for (const [lang, file] of Object.entries(TERMS)) {
  for (const x of termQuestions([...TERM_IDS], file, "seed")) {
    if (x.kind !== "term") throw new Error("kind");
    const at = `${lang} ${x.id}`;
    assert.equal(new Set(x.options).size, 3, at);
    assert.equal(x.options[x.answer], file.terms[x.id].name, at);
    for (const o of x.options) assert.equal(termMeta(TERM_IDS.find((id) => file.terms[id].name === o)!).theme, termMeta(x.id).theme, at);
    const asked = hideTerm(x.plain, x.names);
    assert.ok(!asked.toLowerCase().includes(x.options[x.answer].toLowerCase()), `${at}: the question gives the answer away`);
    assert.ok((asked.match(/____/g) ?? []).length <= 3, `${at}: "${asked}" has too many holes to read`);
  }
}
console.log("QUIZ OK");
