/** V_37: Calm, Quick, Full; the list the player reads; the stories a device keeps; the calm email. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderMorning, renderSectionMail } from "../../src/lib/alerts";
import { makeT } from "../../src/lib/i18n";
import { LANGUAGES } from "../../src/lib/languages";
import { PLAY_WORDS, cardParts, partsOf, playItems, playWords, type PlaySource } from "../../src/lib/play-queue";
import { CALM_STORIES, READING_KEY, calmStories, isReading, steadyMove } from "../../src/lib/reading";
import { FILE_MAX, mergeSaved, readSavedPage, savedPage } from "../../src/lib/saved-file";
import { SAVED_MAX, drop, isSavedStories, keep, toSaved, type SavedStory } from "../../src/lib/saved-stories";
import type { StoryCard } from "../../src/lib/stories/types";
import type { Digest, Quote } from "../../src/lib/types";

const src = (f: string) => readFileSync(`src/${f}`, "utf8");
const en = makeT("en");

/* ---- the choice */
assert.ok(isReading("calm") && !isReading("slow") && !isReading(null) && !isReading(["calm"]));
// Set before the first paint, or Calm would flash the usual page.
assert.ok(src("app/layout.tsx").includes(READING_KEY) || src("app/layout.tsx").includes("READING_KEY"), "the head script reads the choice");

/* ---- a shared link to a story Calm would leave out shows it all the same */
const ids = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
const shown = (asked?: string | null) => calmStories(ids, asked).map((s) => s.id).join("");
assert.deepEqual([shown(), shown("b"), shown("e"), shown("gone"), shown(null)], ["abc", "abc", "eab", "abc", "abc"]);

/* ---- an ordinary day: the size that three in four earlier sessions stayed within */
const day = (i: number) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10);
/** Daily moves in %, then today's. */
const index = (moves: number[], today: number, extra: Partial<Quote> = {}): Quote => {
  const closes = moves.reduce((a, m) => [...a, a.at(-1)! * (1 + m / 100)], [100]);
  const history = [...closes, closes.at(-1)! * (1 + today / 100)].map((c, i) => [day(i), c] as [string, number]);
  return { symbol: "^GSPC", name: "S&P 500", price: history.at(-1)![1], changePct: today, history, session: history.at(-1)![0], ...extra } as unknown as Quote;
};
const usual = Array.from({ length: 20 }, (_, i) => (i % 4 === 3 ? 2 : 0.5) * (i % 2 ? -1 : 1));
assert.deepEqual(steadyMove(index(usual, -0.4)), { move: 0.4, usual: 0.5, within: 15, days: 20 }, "a fall inside the range is ordinary too");
assert.equal(steadyMove(index(usual, 0.9)), null, "a bigger move is not called ordinary");
assert.equal(steadyMove(index(usual.slice(0, 14), 0.1)), null, "too few days to say");
assert.equal(steadyMove(index(usual, 0.1, { stale: true } as Partial<Quote>)), null, "an old price says nothing about today");
assert.equal(steadyMove(index(usual, 0.1, { symbol: "^TNX" })), null, "a yield moves in points");
assert.equal(steadyMove(undefined), null);

/* ---- Calm has no price colors: every up and down goes through the tokens it turns off */
const css = ["1-core", "2-components", "3-reading-and-wide"].flatMap((f) => { try { return [src(`app/styles/${f}.css`)]; } catch { return []; } }).join("\n");
assert.match(css, /\[data-mode="calm"\][^{]*\{[^}]*--up:[^}]*--down:/s);
for (const cls of ["up", "down"]) assert.match(css, new RegExp(`\\.${cls}\\s*\\{[^}]*var\\(--${cls}\\)`));

/* ---- small tablets: the site name gives way before the section tabs do, and counts are dots, or "Vietnam" is cut off */
assert.match(css, /\.topbar-inner \.brand \{ flex: 0 999 auto;/);
assert.match(css, /max-width: 860px\) \{[^\n]*\.topbar \.segmented \.badge \{ position: absolute;/);

/* ---- what is read aloud */
const card = (i: number): StoryCard => ({ id: `s${i}`, title: `Title ${i}.`, what: `What ${i}.`, why: `Why ${i}.`, lang: "en", memberIds: [`n${i}`], outlets: ["Reuters"], markets: [], concepts: [], kind: "important", world: "", past: null, scope: "us", explainedAt: "", outletsAtExplain: 1 });
const news = Array.from({ length: 5 }, (_, i) => ({ id: `n${i}`, title: `Headline ${i}`, link: `https://x.test/${i}`, source: "Reuters", publishedAt: "2026-12-22T10:00:00Z" }));
const digest = { section: "us", language: "en", generatedAt: "2026-12-22T12:00:00Z", news, bigPicture: ["Big one."], stories: [0, 1, 2, 3, 4].map(card), analysis: { headline: "Big one.", summary: ["Second line."], keyEvents: [], watchNext: [], movers: [], events: [], outlook: [{ ticker: "XYZQ", interest: "XYZQ", action: "hold", direction: "up", reasoning: "r", actionTrigger: "Hold it.", confidence: 0.7, horizon: "1d" }], mood: "neutral" } } as unknown as Digest;
const from: PlaySource = { digest, reading: "quick", lang: "en", top: ["Big one.", "Second line."], topLang: "en", day: { title: "Today in the US", lines: [{ label: "Rates", text: ["The rate is 4%."] }] } };
const quick = playItems("day", from, en);
assert.deepEqual(quick.map((i) => i.id), ["hero", "day", "s0", "s1", "s2", "s3", "s4"], "in the order of the page");
assert.ok(quick.at(-1)!.say.at(-1)!.text === en("story.done"), "it says when it is over");
const calm = playItems("day", { ...from, reading: "calm", extra: "An ordinary day." }, en);
assert.deepEqual(calm.map((i) => i.id), ["hero", "s0", "s1", "s2"], "Calm: no numbers of the day, three stories");
assert.equal(calm[0].say.at(-1)!.text, "An ordinary day.");
assert.equal(calm.at(-1)!.say.at(-1)!.text, en("calm.end"));
assert.ok(!JSON.stringify(quick).includes("XYZQ"), "a prediction is never read out");
assert.deepEqual(playItems("s3", from, en).map((i) => i.id), ["s3"]);
assert.deepEqual(playItems("gone", from, en), [], "a story the briefing dropped");
// Every sentence keeps its own language: an English card on a Vietnamese page, with the page's own lines in Vietnamese.
const vi = makeT("vi");
const mixed = playItems("day", { ...from, lang: "vi" }, vi);
assert.deepEqual([...new Set(mixed.find((i) => i.id === "s1")!.say.map((s) => s.lang))], ["en"]);
assert.ok(!mixed.find((i) => i.id === "s1")!.say[0].text.includes(vi("story.why")), "no Vietnamese label in an English voice");
assert.equal(mixed.at(-1)!.say.at(-1)!.lang, "vi");
// Without AI: a Vietnamese headline is read by a Vietnamese voice until it is translated.
const plainOf = (titleOrig?: string) => ({ ...digest, section: "vn", stories: undefined, bigPicture: undefined, news: [{ ...news[0], title: "Tin", titleOrig }], plainStories: [{ id: "p", kind: "important", title: "Tin", headId: "n0", outlets: ["A", "B"], at: "", links: [], symbols: [] }] }) as unknown as Digest;
assert.deepEqual(playItems("p", { ...from, digest: plainOf() }, en)[0].say.map((s) => s.lang), ["vi", "en"]);
assert.deepEqual(playItems("p", { ...from, digest: plainOf("Tin gốc") }, en)[0].say.map((s) => s.lang), ["en", "en"]);
const parts = partsOf(quick);
assert.ok(parts.every((p) => p.text.trim()) && parts.every((p, i) => !i || p.item >= parts[i - 1].item), "short parts, in order");

/* ---- stories kept on the device */
const now = new Date("2026-12-22T18:00:00Z");
const one = toSaved(digest, "s1", now)!;
assert.deepEqual([one.title, one.what, one.lang, one.links.map((l) => l.link)], ["Title 1.", "What 1.", "en", ["https://x.test/1"]]);
assert.equal(toSaved(digest, "gone", now), null);
assert.ok(isSavedStories(JSON.parse(JSON.stringify([one, toSaved(plainOf(), "p", now)]))), "what is written can be read again");
for (const bad of [null, {}, [null], [{ ...one, title: 1 }], [{ ...one, links: [null] }], [{ ...one, why: {} }], [{ ...one, links: undefined }]]) assert.ok(!isSavedStories(bad), JSON.stringify(bad));
const many = Array.from({ length: SAVED_MAX + 5 }, (_, i) => ({ ...one, id: `k${i}` })).reduce<SavedStory[]>((l, s) => keep(l, s), []);
assert.deepEqual([many.length, many[0].id, many.at(-1)!.id], [SAVED_MAX, `k${SAVED_MAX + 4}`, "k5"], "newest first, the oldest make room");
assert.equal(keep(many, many[3]).length, SAVED_MAX, "saved twice is kept once");
assert.ok(!drop(many, "k9").some((s) => s.id === "k9"));

/* ---- the same as one file, to keep or to move */
const evil = { ...one, id: "evil", title: '</script><img src=x onerror="alert(1)">', links: [{ source: "<b>", title: "t", link: "javascript:alert(1)" }, { source: "ok", title: "t", link: "https://x.test/ok" }] };
const heads = [{ id: "h1", title: "A <i>headline</i>", link: "https://x.test/h", source: "AP", publishedAt: "2026-12-22T10:00:00Z", tags: ["x"] }] as never;
const page = savedPage({ stories: [one, evil], headlines: heads }, { lang: "en", title: "Saved", headlines: "Headlines", date: (d) => d });
assert.equal(page.match(/<\/script>/g)!.length, 1, "no text can close the data block");
assert.ok(!page.includes("<img") && !page.includes("<i>") && !/href="javascript/.test(page), "texts are text");
const back = readSavedPage(page)!;
assert.deepEqual(back.stories[0], one, "what goes in comes out");
assert.equal(back.stories[1].title, evil.title);
assert.deepEqual(back.stories[1].links.map((l) => l.link), ["https://x.test/ok"], "only web addresses come back");
assert.deepEqual(Object.keys(back.headlines[0]), ["id", "title", "link", "source", "publishedAt"], "only the known fields");
for (const bad of ["", "<html></html>", page.replace('"stories":[', '"stories":[1,'), page.slice(0, page.indexOf("application/json") + 60), page + "x".repeat(FILE_MAX)]) assert.equal(readSavedPage(bad), null);
const older = { ...one, id: "old", savedAt: "2026-12-01T00:00:00Z" };
assert.deepEqual(mergeSaved([one], [older, { ...one, title: "changed" }, older]).map((s) => [s.id, s.title]), [["s1", "Title 1."], ["old", "Title 1."]], "new ones join by date, nothing here is replaced, nothing twice");
assert.equal(mergeSaved(many, [older]).length, SAVED_MAX);

/* ---- a story's own page, part by part */
const whole = { ...card(1), world: "World 1.", watch: "Watch 1." };
assert.deepEqual(cardParts(whole, en, "en").map((i) => i.id), ["what", "why", "world", "watch"]);
assert.deepEqual(cardParts(card(1), en, "en").map((i) => i.id), ["what", "why"], "empty parts are left out");
assert.ok(cardParts(whole, vi, "vi").every((i) => i.say.every((x) => x.lang === "en")) && !cardParts(whole, vi, "vi")[1].say[0].text.includes(vi("story.why")));
assert.ok(PLAY_WORDS.every((k) => playWords(vi)[k] && playWords(vi)[k] !== k), "every word the player asks for");
const used = [...src("components/player-box.tsx").matchAll(/t\((?:playing \? )?"([a-z]+\.\w+)"(?: : "([a-z]+\.\w+)")?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean);
assert.ok(used.length > 10);
assert.deepEqual(used.filter((k) => !(PLAY_WORDS as readonly string[]).includes(k)), [], "add these to PLAY_WORDS");

/* ---- the calm email: the big picture, three stories, the end; in every language */
const ctx = { interests: [], calls: [{ ticker: "XYZQ", interest: "XYZQ", action: "hold", direction: "up", confidence: 70, reasoning: "r", actionTrigger: "Hold it.", horizon: "1d" }], digests: { interests: digest }, calendar: [], trackSummary: undefined } as never;
for (const { code } of LANGUAGES) {
  const t = makeT(code);
  const m = renderMorning(ctx, t, code, now, "America/New_York", true);
  assert.ok(m.html.includes("Title 2.") && !m.html.includes("Title 3."), `${code}: ${CALM_STORIES} stories`);
  assert.ok(m.text.includes(t("calm.end")) && m.text.includes(t("mail.calmWhy")), `${code}: says it is the end, and why it is short`);
  assert.ok(!/XYZQ/.test(m.html + m.text) && !/#(1a7f37|d70015|34c759|ff3b30)/i.test(m.html), `${code}: no calls, no price colors`);
}
assert.ok(!renderSectionMail("us", digest, [{ ticker: "XYZQ", interest: "XYZQ", action: "hold", direction: "up", confidence: 70, reasoning: "r", actionTrigger: "Hold it." }] as never, en, "en", now, "America/New_York", null, true).text.includes("XYZQ"));
assert.ok(renderMorning(ctx, en, "en", now).text.length > renderMorning(ctx, en, "en", now, "America/New_York", true).text.length, "Quick and Full keep the usual email");
console.log("READING OK");
