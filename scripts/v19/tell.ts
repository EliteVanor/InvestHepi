/** V_45: "Explain it to...". The three versions, the links people send, the pictures' letters and the frame for a blog. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fitPicture, TALL, type PictureBlock } from "../../src/components/tall-picture";
import { makeT } from "../../src/lib/i18n";
import { LANGUAGES } from "../../src/lib/languages";
import { browserLang, linkToSend, pageLang } from "../../src/lib/page-lang";
import { mentionsIn } from "../../src/lib/mentions";
import { firstSentences, HOME_LINES, tell, TELL_TO, tellText, topicsOf, type TellStory } from "../../src/lib/tell/make";
import { pageTo, tellImage, tellPath } from "../../src/lib/tell/path";
import { TELL, TOPICS, tellWords } from "../../src/lib/tell/words";

const story = (o: Partial<TellStory> = {}): TellStory => ({
  id: "oil", title: "Oil jumps after a surprise cut", lang: "en", what: "OPEC+ agreed to cut output. Crude rose within minutes of the statement.", why: "Fuel costs more.", outlets: ["Reuters", "AP"], at: "2026-12-24T03:00:00Z",
  markets: [{ symbol: "CL=F", pct: 3.9, direction: "up", text: "Less supply." }], concepts: [], heads: [], ...o,
});
const plain = (o: Partial<TellStory> = {}) => story({ what: "", why: "", markets: [], title: "Ferry service returns to the islands", heads: [{ source: "Reuters", title: "Ferries are back" }, { source: "AP", title: "Islands see first ferry" }], ...o });

/* ---- words: every language has every key, with the same blanks */
const blanks = (s: string) => (s.match(/\{\w\}/g) ?? []).sort().join("");
for (const { code } of LANGUAGES) {
  const w = tellWords(code);
  assert.deepEqual(Object.keys(w).sort(), Object.keys(TELL.en).sort(), code);
  for (const k of Object.keys(TELL.en) as (keyof typeof TELL.en)[]) {
    if (k === "topics") continue;
    assert.ok((w[k] as string).trim(), `${code}.${k}`);
    assert.equal(blanks(w[k] as string), blanks(TELL.en[k] as string), `${code}.${k}`);
    assert.ok(!/[—]/.test(w[k] as string), `${code}.${k}: no em dash`);
  }
  for (const t of TOPICS) assert.ok(w.topics[t].length > 20, `${code}.${t}`);
}

/* ---- what a story can touch at home, and the words that only look like it */
const about = (title: string, lang = "en") => topicsOf(plain({ title, lang, heads: [] }));
for (const [title, lang, want] of [
  ["Gold hits a record", "en", "gold"], ["Giá vàng tăng", "vi", "gold"], ["金价创新高", "zh", "gold"], ["金相場が最高値", "ja", "gold"], ["금값 사상 최고", "ko", "gold"], ["El oro sube", "es", "gold"], ["Le cours de l'or monte", "fr", "gold"], ["Goldpreis steigt", "de", "gold"],
  ["Oil falls again", "en", "oil"], ["Giá xăng giảm", "vi", "oil"], ["Ölpreise fallen", "de", "oil"], ["Le pétrole recule", "fr", "oil"], ["원유 급등", "ko", "oil"], ["Bitcoin drops", "en", "crypto"],
] as const)
  assert.ok(about(title, lang).includes(want), `${title}: ${about(title, lang)}`);
for (const [title, lang] of [
  ["Golden Globes open tonight", "en"], ["Swimmer wins gold medal", "en"], ["Goldman hires a new chef", "en"], ["Lá vàng mùa thu ở Hà Nội", "vi"], ["Le train ou l'avion, or il pleut", "fr"], ["Medalla de oro olímpico", "es"], ["An oil painting returns", "en"], ["Öffentliche Schulen öffnen", "de"],
] as const)
  assert.ok(!about(title, lang).some((x) => ["gold", "oil", "crypto"].includes(x)), `${title}: ${about(title, lang)}`);
// The title comes first, the shares line only where the story is about shares.
assert.deepEqual(topicsOf(story({ markets: [{ symbol: "^GSPC" }, { symbol: "CL=F" }] })), ["oil"]);
assert.deepEqual(topicsOf(plain({ title: "A quiet day", heads: [], markets: [{ symbol: "^GSPC" }] })), ["stocks"]);
assert.ok(topicsOf(story({ title: "Gold, oil, bitcoin and the dollar", markets: [{ symbol: "EURUSD=X" }] })).length <= HOME_LINES);
// A city is not its stock index: "a flight to Shanghai" brought the line about shares.
assert.ok(!mentionsIn("Airline offers fliers $8,000 to leave Shanghai flight", "000001.SS"));
assert.ok(mentionsIn("Shanghai stocks slip as banks fall", "000001.SS"));

/* ---- the versions, 8 languages, explained or headlines only */
for (const { code } of LANGUAGES) {
  const t = makeT(code);
  const w = tellWords(code);
  for (const s of [story(), story({ markets: [], why: "" }), story({ markets: [{ symbol: "^TNX", pct: 2, direction: "up", text: "Yields." }] }), plain(), plain({ heads: [{ source: "Reuters", title: "Ferries are back" }] }), plain({ outlets: [], heads: [], title: "Fed holds rates" })]) {
    const d = tell(s, t, code);
    assert.equal(d.questions.length, 2, `${code} ${s.title}: always two questions`);
    assert.notEqual(d.questions[0].q, d.questions[1].q);
    assert.ok(d.questions.every((x) => x.q.trim() && x.a.trim()));
    assert.ok(d.home.length >= 1 && d.home.length <= HOME_LINES);
    for (const to of TELL_TO) {
      const text = tellText(d, to, t, code);
      assert.ok(text.startsWith(s.title), "the title first");
      assert.ok(!/[{}]|undefined|NaN|tell\.|vd\./.test(text), text);
      assert.ok(!/https?:|\/tell\/|lang=/.test(text), "the address is added by the sheet");
      if (s.outlets.length) assert.ok(text.includes("Reuters"), "it says who reported it");
      assert.ok(text.includes("2026"), "and when");
    }
    const friend = tellText(d, "friend", t, code).split("\n\n")[0].split("\n");
    assert.equal(friend.length, 3, `${code}: three lines for a friend`);
    const parents = tellText(d, "parents", t, code);
    assert.ok(parents.includes(w.scam) && parents.includes(w.info), "the warning about being rushed");
    assert.equal(tellText(d, "class", t, code).includes(t("story.trust")), d.explained, "AI is named exactly where AI wrote");
  }
}
const en = makeT("en");
const y = tell(story({ title: "Fed officials split", markets: [{ symbol: "^TNX", pct: 2, direction: "up", text: "Yields." }, { symbol: "^VIX", pct: 5, direction: "up", text: "Nerves." }] }), en, "en");
assert.ok(!y.questions.some((x) => /would you expect the price/i.test(x.q)) && !y.numbers.length, "a yield has no price that rises");
assert.match(tell(story({ markets: [{ symbol: "CL=F", pct: 0.04 }] }), en, "en").numbers[0], /same|flat|hardly|almost|little/i, "0.04% is no rise");
// Without its explanation, no version says more than the headline.
assert.match(tellText(tell(plain(), en, "en"), "parents", en, "en"), /Only the headlines are known here/);
assert.equal(firstSentences("One. Two is a longer sentence that goes on for a while. Three.", "en", 20), "One. Two is a longer sentence that goes on for a while.");
assert.equal(firstSentences("油价上涨。这是第二句。", "zh", 3), "油价上涨。");

/* ---- the links: the reader's own language, and nothing about the sender */
assert.equal(browserLang("fr-CA,fr;q=0.9,en;q=0.8"), "fr");
assert.equal(browserLang("sv,nl;q=0.8"), null);
assert.equal(pageLang({ lang: "vi", hl: "en" }, "de"), "vi", "a choice wins");
assert.equal(pageLang({ hl: "vi" }, "de-DE"), "de", "the one who opens it reads their own language");
assert.equal(pageLang({ hl: "vi" }, null), "vi", "a chat app's preview says nothing: the sender's text");
assert.equal(pageLang({ hl: "vi" }, "sv"), "vi");
assert.equal(pageLang({ lang: ["vi", "en"], hl: "x" }, null), "en");
assert.equal(linkToSend("/day/world?lang=vi", "vi"), "/day/world?hl=vi");
assert.equal(linkToSend("https://x.test/tell/vn/a~2?to=class&lang=de#q", "de"), "https://x.test/tell/vn/a~2?to=class&hl=de#q");
assert.equal(linkToSend("/learn", "xx"), "/learn");
assert.equal(tellPath("vn", "a~2", "class"), "/tell/vn/a~2?to=class");
assert.equal(tellImage("vn", "a", "ja"), "/tell/vn/a/image?lang=ja");
assert.equal(pageTo("teacher"), "parents");
// No sent address in the code sets the receiver's language.
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const src = files(path.join(__dirname, "../../src")).filter((f) => /\.tsx?$/.test(f));
for (const f of src) for (const line of readFileSync(f, "utf8").split("\n")) if (/navigator\.share\(|shareText\(|clipboard\.writeText\(/.test(line)) assert.ok(!/[?&]lang=/.test(line), `${f}: ${line.trim()} sends its own language along`);

/* ---- pictures: Chinese, Japanese and Korean have their own letter shapes */
const { shapes } = { shapes: readFileSync(path.join(__dirname, "../../src/components/share-frame.tsx"), "utf8") };
for (const l of ["zh-CN", "ja-JP", "ko-KR"]) assert.ok(shapes.includes(l), l);
for (const f of src) {
  const s = readFileSync(f, "utf8");
  if (s.includes("new ImageResponse(") && /[^A-Za-z]t\(|sentence|words/i.test(s) && !/opengraph-image|icon/.test(f)) assert.ok(/<(ShareFrame|TallPicture)[\s\S]{0,40}lang=/.test(s), `${f}: a picture with words says its language`);
}
const room = (n: number, chars: number): PictureBlock[] => [{ label: "x", lines: Array.from({ length: n }, () => "w".repeat(chars)) }, { lines: ["source"], quiet: true }];
assert.equal(fitPicture("Short", room(1, 40)).size, 46);
assert.ok(fitPicture("Short", room(8, 90)).size < 46);
const cut = fitPicture("Long ".repeat(20), room(30, 200));
assert.equal(cut.size, 34, "never smaller than a phone shows legibly");
assert.ok(cut.blocks[0].lines.length < 30 && cut.blocks[1].lines.length === 1, "lines go from the longest list, the source stays");
assert.deepEqual(TALL, { width: 1080, height: 1350 });

/* ---- the frame for a blog: no script, no cookie, nothing loaded */
const embed = readFileSync(path.join(__dirname, "../../src/app/embed/route.ts"), "utf8");
assert.ok(!/<script|<img|<form|set-cookie|fetch\(/i.test(embed));
assert.match(embed, /rel="noopener"/);

console.log("TELL OK");
