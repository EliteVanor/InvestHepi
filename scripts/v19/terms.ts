/** V_34: the built-in glossary: complete in every language, linked to itself, found in news text, and brought back on the right day. */
import assert from "node:assert/strict";
import { weekdayIndex, wordOfDay, wordsFor } from "../../src/lib/terms/daily";
import { LANGUAGES } from "../../src/lib/languages";
import { conceptSlug } from "../../src/lib/stories/view";
import { finderIn, TERMS, termsIn } from "../../src/lib/terms/all";
import { isTermId, TERM_IDS, termForSlug, termMeta, THEMES, type TermId } from "../../src/lib/terms/ids";
import { foldSearch, makeFinder, MARKS_MAX, markTerms } from "../../src/lib/terms/match";
import { answered, dayOf, dueTerms, readReview, startOver, type Review } from "../../src/lib/terms/review";

// --- The list ---
assert.equal(TERM_IDS.length, 60);
for (const th of THEMES) assert.ok(TERM_IDS.some((id) => termMeta(id).theme === th), th);
const slugOwner = new Map<string, TermId>();
for (const id of TERM_IDS) {
  const { see, slugs = [] } = termMeta(id);
  assert.equal(see.length, 3, `${id}: three terms to read next`);
  for (const s of see) assert.ok(isTermId(s) && s !== id, `${id} → ${s}`);
  for (const s of [id, ...slugs]) {
    assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/, s);
    assert.ok(!slugOwner.has(s), `${s} is claimed by ${slugOwner.get(s)} and ${id}`);
    slugOwner.set(s, id);
  }
}
assert.equal(termForSlug(conceptSlug("Lãi suất")), "interest-rate");
assert.equal(termForSlug(conceptSlug("rate cut")), "interest-rate");
assert.equal(termForSlug("opec"), undefined);

// --- Every term in every language ---
const nums = (s: string) => (s.match(/\d/g) ?? []).length;
for (const { code } of LANGUAGES) {
  const file = TERMS[code];
  assert.deepEqual(Object.keys(file.terms).sort(), [...TERM_IDS].sort(), `${code} has exactly the 60 terms`);
  const formOwner = new Map<string, string>();
  const names = new Set<string>();
  for (const id of TERM_IDS) {
    const t = file.terms[id];
    const at = `${code} ${id}`;
    assert.ok(t.name && t.plain && t.example && t.forms.length, at);
    assert.ok(!names.has(t.name), `${at}: name used twice`);
    names.add(t.name);
    assert.ok(t.plain.length <= 260 && t.example.length <= 260, `${at}: short enough for a sheet (${t.plain.length}, ${t.example.length})`);
    assert.ok(nums(t.example) > 0, `${at}: the example has a number`);
    assert.ok(!/[—;；]|\.\.\./.test(t.plain + t.example), `${at}: no dashes or semicolons`);
    for (const s of [t.name, t.plain, t.example, ...t.forms]) assert.equal(s, s.normalize("NFC").trim(), at);
    for (const f of [...t.forms, ...(t.loose ?? [])]) {
      assert.ok(!formOwner.has(f), `${at}: "${f}" also belongs to ${formOwner.get(f)}`);
      formOwner.set(f, id);
      assert.ok(!file.stops?.includes(f), `${at}: "${f}" is also a stop`);
      const hit = markTerms(f, makeFinder(file, true), new Set());
      assert.deepEqual(hit, [{ text: f, id }], `${at}: "${f}" is found as itself`);
    }
  }
  // A glossary text that uses another glossary word shows it as a link: the page and the sheet both draw these pieces.
  for (const id of TERM_IDS) {
    const t = file.terms[id];
    const seen = new Set<TermId>([id]);
    const linked = [t.plain, t.example].flatMap((s) => markTerms(s, finderIn(code, true), seen, 99)).filter((p) => p.id);
    assert.ok(linked.every((p) => p.id !== id), `${code} ${id} never links to itself`);
    const again = new Set(linked.map((p) => p.id));
    for (const p of [t.plain, t.example].flatMap((s) => markTerms(s, finderIn(code, true), new Set(), 99))) assert.ok(!p.id || p.id === id || again.has(p.id), `${code} ${id}: "${p.text}" is not linked`);
  }
}
assert.equal(termsIn("xx"), TERMS.en);

// --- Finding words in the news ---
const find = (lang: string, text: string, loose = false) => markTerms(text, finderIn(lang, loose), new Set(), 99).filter((p) => p.id).map((p) => `${p.text}=${p.id}`);
assert.deepEqual(find("en", "Higher bond yields hit stocks; bonds fell."), ["bond yields=bond-yield", "stocks=stock", "bonds=bond"], "the longest form wins");
assert.deepEqual(find("en", "The Fed is fed up. Federal agents left by default."), ["The Fed=federal-reserve"], "whole words, capitals as written, stops");
assert.deepEqual(find("en", "Tariffs rise. New tariffs follow."), ["Tariffs=tariff"], "sentence start, first use only");
assert.deepEqual(find("en", "The consumer price index and the food price index"), ["consumer price index=cpi"]);
assert.deepEqual(find("en", "Interest\u00a0rates and the purchasing managers’ index"), ["Interest\u00a0rates=interest-rate", "purchasing managers’ index=pmi"], "odd spaces and curly quotes");
assert.deepEqual(find("vi", "Khối ngoại bán ròng, lãi suất huy động tăng."), ["Khối ngoại bán ròng=foreign-net-selling", "lãi suất huy động=interest-rate"]);
assert.deepEqual(find("vi", "Công ty Cổ phần Sữa Việt Nam trả cổ tức"), ["cổ tức=dividend"], "a company's name is no term");
assert.deepEqual(find("vi", "Lãi suất tăng".normalize("NFD")), ["Lãi suất=interest-rate"], "text with separate accents");
assert.deepEqual(find("vi", "giá trần nhà"), ["giá trần=price-limit"]);
assert.deepEqual(find("vi", "giá trầnh"), [], "a Vietnamese syllable is never cut");
assert.deepEqual(find("ja", "日銀は利上げを見送り、円安が進んだ。株式会社トヨタ"), ["日銀=central-bank", "利上げ=interest-rate", "円安=exchange-rate"]);
assert.deepEqual(find("zh", "美联储降息后,ETF资金流入,消费者信心指数上升"), ["美联储=federal-reserve", "降息=interest-rate", "ETF=etf"]);
assert.deepEqual(find("ko", "연준이 기준금리를 내리고 ETF가 올랐다"), ["연준=federal-reserve", "기준금리=interest-rate", "ETF=etf"]);
assert.deepEqual(find("fr", "Le cours de l’action baisse, la hausse des taux inquiète"), ["cours de l’action=stock", "hausse des taux=interest-rate"]);
assert.deepEqual(find("es", "Las acciones del gobierno contra la inflación"), ["inflación=inflation"], "'acciones' alone may be deeds, not shares");
assert.deepEqual(find("es", "Las acciones suben", true), ["acciones=stock"], "in the glossary's own texts it is the word");
const many = "Stocks, bonds, inflation, tariffs, dividends, recession, GDP and buybacks";
assert.equal(markTerms(many, finderIn("en"), new Set()).filter((p) => p.id).length, MARKS_MAX, "never more than a card can carry");
assert.equal(markTerms(many, finderIn("en"), new Set()).map((p) => p.text).join(""), many, "nothing of the text is lost");
const seen = new Set<TermId>();
markTerms("Stocks fell.", finderIn("en"), seen);
assert.deepEqual(markTerms("Stocks rose.", finderIn("en"), seen), [{ text: "Stocks rose." }], "one mark per card, across its parts");
assert.deepEqual(markTerms("", finderIn("en"), new Set()), [{ text: "" }]);
{
  const long = "stock of bonds and the Fed ".repeat(4000);
  const t0 = Date.now();
  markTerms(long, finderIn("en"), new Set(), 99);
  assert.ok(Date.now() - t0 < 1500, `100 kB in ${Date.now() - t0} ms`);
}
assert.equal(foldSearch("Lãi suất ĐIỀU hành"), "lai suat dieu hanh");
assert.equal(foldSearch("債券利回り"), "債券利回り");
assert.equal(foldSearch("Zinssätze, Straße"), "zinssatze strasse");
assert.equal(foldSearch("금리"), "금리", "Korean syllables stay whole");

// --- When a word comes back ---
const day = (d: number, h = 9) => new Date(2026, 11, d, h);
let r: Review = startOver({}, "dividend", day(22, 23));
assert.deepEqual(dueTerms(r, day(22, 23)), [], "not on the same day");
assert.deepEqual(dueTerms(r, day(23, 0)), ["dividend"], "the next calendar day, however late it was opened");
r = answered(r, "dividend", true, day(23));
assert.deepEqual([dueTerms(r, day(25)), dueTerms(r, day(26))], [[], ["dividend"]], "right once: three days on");
r = answered(r, "dividend", true, day(28));
assert.deepEqual([dueTerms(r, new Date(2027, 0, 3)), dueTerms(r, new Date(2027, 0, 4))], [[], ["dividend"]], "right twice: seven days after the answer, not after the due day");
assert.deepEqual(answered(r, "dividend", true, new Date(2027, 0, 4)), {}, "right three times: forgotten");
r = answered(r, "dividend", false, new Date(2027, 0, 4));
assert.deepEqual(r, { dividend: { step: 0, due: "2027-01-05" } }, "wrong: from the start");
assert.deepEqual(answered({}, "bond", true, day(22)), { bond: { step: 1, due: "2026-12-25" } });
assert.deepEqual(dueTerms({ bond: { step: 0, due: "2026-12-22" }, etf: { step: 1, due: "2026-12-20" } }, day(22)), ["etf", "bond"], "the longest waiting first");
assert.equal(dayOf(day(22, 23)), "2026-12-22");
assert.deepEqual(readReview('{"bond":{"step":0,"due":"2026-12-22","x":1},"nope":{"step":0,"due":"2026-12-22"},"etf":{"step":9,"due":"2026-12-22"},"index":{"step":1,"due":"soon"}}'), { bond: { step: 0, due: "2026-12-22" } });
for (const bad of [null, "", "[1]", "null", "{", '"x"']) assert.deepEqual(readReview(bad), {});
/* ---------------- the word of the day in the 07:00 emails */
{
  assert.deepEqual(["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"].map((d) => weekdayIndex(d) - weekdayIndex("2026-12-18")), [0, 0, 0, 1], "a weekend is its Friday, Monday is the next");
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 21) + i * 86_400_000)).filter((d) => d.getUTCDay() % 6).map((d) => d.toISOString().slice(0, 10));
  assert.equal(new Set(days.slice(0, 20).flatMap(wordsFor)).size, 60, "four weeks of weekdays go through all 60 words");
  for (const d of days) assert.equal(new Set(wordsFor(d).map((id) => termMeta(id).theme)).size >= 2, true, `${d}: ${wordsFor(d)}`);
  const quiet = days.slice(0, 20).map((d) => wordOfDay(d, [], "en"));
  assert.equal(new Set(quiet).size, 20, "no word twice in a month");
  assert.notEqual(wordOfDay(days[0], [], "en"), wordOfDay(days[20], [], "en"), "the next round takes the day's other words");
  for (const d of days.slice(0, 20))
    for (const id of wordsFor(d)) assert.equal(wordOfDay(d, ["Nothing here.", `About ${TERMS.vi.terms[id].forms[0]} today.`], "vi"), id, `${d}: the word the briefing uses wins`);
}
console.log("TERMS OK");
