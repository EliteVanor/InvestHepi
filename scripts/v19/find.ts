/**
 * V_44: one search for companies, words, days, dates, help pages, stories and headlines; and what each day said, kept for weeks.
 * Ten fixed searches in each of the 8 languages on made-up history, wrong letters, nothing found, filters, the cost of a search,
 * and that nothing typed is stored, logged or put in an address.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clock, db, fakeFetch, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-24T05:00:00Z"); // Thursday
simEnv();
const asked: string[] = [];
/** Only the store answers: the search's own lists must do without Yahoo, Nasdaq and the feeds. */
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith("https://fake.upstash.test")) return fakeFetch(input, init);
  asked.push(url);
  return new Response("", { status: 503 });
}) as typeof fetch;
const written: string[] = [];
for (const k of ["log", "warn", "error", "info"] as const) {
  const real = console[k];
  console[k] = (...a: unknown[]) => {
    written.push(a.map(String).join(" "));
    if (k === "log") real(...a);
  };
}

const MON = "2026-12-21";
/** What is typed, the kind that must come first, and its first row's id (or a part of its title). */
const FIXED: Record<string, [string, string, string][]> = {
  en: [["vinamik", "company", "VNM.VN"], ["apple", "company", "AAPL"], ["inflation", "word", "inflation"], ["infltion", "word", "inflation"], ["monday", "day", MON], ["yesterday", "day", "2026-12-23"], ["12/21", "day", MON], ["blue whale", "story", "whale"], ["gold", "company", "GC=F"], ["tanker", "headline", "tanker"]],
  vi: [["vinamik", "company", "VNM.VN"], ["hoa phat", "company", "HPG.VN"], ["lai suat", "word", "interest-rate"], ["lạm phát", "word", "inflation"], ["thứ 2", "day", MON], ["hôm qua", "day", "2026-12-23"], ["21/12", "day", MON], ["cá voi", "story", "whale"], ["vàng", "company", "GC=F"], ["tau cho dau", "headline", "tanker"]],
  zh: [["苹果", "company", "AAPL"], ["英伟达", "company", "NVDA"], ["通货膨胀", "word", "inflation"], ["利率", "word", "interest-rate"], ["星期一", "day", MON], ["昨天", "day", "2026-12-23"], ["12月21日", "day", MON], ["blue whale", "story", "whale"], ["vinamik", "company", "VNM.VN"], ["tanker", "headline", "tanker"]],
  ja: [["トヨタ", "company", "TM"], ["エヌビディア", "company", "NVDA"], ["インフレ", "word", "inflation"], ["金利", "word", "interest-rate"], ["月曜日", "day", MON], ["昨日", "day", "2026-12-23"], ["12月21日", "day", MON], ["blue whale", "story", "whale"], ["日経平均", "company", "^N225"], ["tanker", "headline", "tanker"]],
  ko: [["SK하이닉스", "company", "SKHY"], ["엔비디아", "company", "NVDA"], ["인플레이션", "word", "inflation"], ["금리", "word", "interest-rate"], ["월요일", "day", MON], ["어제", "day", "2026-12-23"], ["12월 21일", "day", MON], ["blue whale", "story", "whale"], ["코스피", "company", "^KS11"], ["tanker", "headline", "tanker"]],
  es: [["vinamik", "company", "VNM.VN"], ["nvidia", "company", "NVDA"], ["inflacion", "word", "inflation"], ["tipo de interés", "word", "interest-rate"], ["lunes", "day", MON], ["ayer", "day", "2026-12-23"], ["21/12", "day", MON], ["blue whale", "story", "whale"], ["oro", "company", "GC=F"], ["tanker", "headline", "tanker"]],
  fr: [["vinamik", "company", "VNM.VN"], ["nvidia", "company", "NVDA"], ["inflation", "word", "inflation"], ["taux d'intérêt", "word", "interest-rate"], ["lundi", "day", MON], ["hier", "day", "2026-12-23"], ["21 déc.", "day", MON], ["blue whale", "story", "whale"], ["cac 40", "company", "^FCHI"], ["tanker", "headline", "tanker"]],
  de: [["vinamik", "company", "VNM.VN"], ["deutsche bank", "company", "DB"], ["Inflation", "word", "inflation"], ["Zinsen", "word", "interest-rate"], ["Montag", "day", MON], ["gestern", "day", "2026-12-23"], ["21.12.", "day", MON], ["blue whale", "story", "whale"], ["dax", "company", "^GDAXI"], ["tanker", "headline", "tanker"]],
};

(async () => {
  const { setJSON } = await import("../../src/lib/store");
  const said = await import("../../src/lib/said");
  const { newsKey } = await import("../../src/lib/headlines");
  const { hlKey } = await import("../../src/lib/headline-translate");
  const { find } = await import("../../src/lib/find/find");
  const { clearCorpus } = await import("../../src/lib/find/corpus");

  /* ---------------- what a day said: kept in short, one entry per section and day */
  const digest = (at: string, stories: { id: string; title: string; what: string }[], language = "en", section = "world") =>
    ({ section, language, generatedAt: at, provider: "gemini:x", news: [{ id: "n1", title: "t", link: "https://example.com/a", source: "Reuters", publishedAt: at }, { id: "n2", title: "t", link: "javascript:alert(1)", source: "Bad", publishedAt: at }], bigPicture: ["Big."], analysis: { headline: "Head", events: [], summary: [] }, stories: stories.map((s) => ({ ...s, why: "Why.", outlets: ["Reuters", "AP"], memberIds: ["n1", "n2"], markets: [], explainedAt: at })) }) as never;
  const WHALE = { id: "whale", title: "A new blue whale song", what: "Researchers found a song nobody knew." };
  await said.keepSaid("digest:world:en", digest("2026-12-21T09:00:00Z", [WHALE, { id: "oil", title: "Crude jumps", what: "OPEC cut output." }]));
  await said.keepSaid("digest:world:en", digest("2026-12-21T19:00:00Z", [{ id: "oil", title: "Crude jumps again", what: "OPEC cut more." }]));
  const read = (k: string) => JSON.parse(db.get(k)!.v) as import("../../src/lib/said").SaidDay;
  const monday = read(`said:world:${MON}`);
  assert.deepEqual(monday.stories.map((s) => s.title), ["Crude jumps again", "A new blue whale song"], "the newest words of a story, and the stories only the morning had");
  assert.deepEqual(monday.stories[0].links, [{ source: "Reuters", link: "https://example.com/a" }], "only real web addresses");
  assert.ok(db.get(`said:world:${MON}`)!.exp! - clock.ms <= said.SAID_KEEP_DAYS * 86400_000, "it goes away by itself");
  // The section's own date: 18:00 UTC on Dec 21 is Dec 22 in Hanoi.
  await said.keepSaid("digest:vn:en", digest("2026-12-21T18:00:00Z", [WHALE], "vi", "vn"));
  assert.ok(db.has("said:vn:2026-12-22") && !db.has(`said:vn:${MON}`));
  await said.keepSaid("digest:world:en", digest("2026-12-21T19:00:00Z", [{ ...WHALE, title: "Bài hát mới của cá voi xanh" }], "vi"), true);
  assert.ok(db.has(`said:world:${MON}:vi`), "a translation beside it");
  const size = db.size;
  await said.keepSaid("digest:9f8e7d6c5b4a:en", digest("2026-12-21T19:00:00Z", [WHALE]));
  assert.equal(db.size, size, "an interest set's briefing is its readers' own: not kept, not searchable");

  /* ---------------- live headlines with one translation */
  await setJSON(newsKey("world"), { at: "2026-12-24T04:50:00Z", items: [{ id: "tanker", title: "Three tanker ships leave the port", link: "https://example.com/tanker", source: "Reuters", publishedAt: "2026-12-24T03:00:00Z" }] }, 3600);
  await setJSON(hlKey("tanker", "vi"), { o: "Three tanker ships leave the port", t: "Ba tàu chở dầu rời cảng" }, 3600);

  /* ---------------- ten fixed searches per language */
  const bad: string[] = [];
  const sent: string[] = [];
  const ask = async (q: string, lang: string, more = {}) => {
    const s = snap();
    const f = await find({ q, lang, tz: "Asia/Seoul", ...more });
    if (since(s).total > 1) sent.push(`${lang} "${q}": ${[...since(s).counts].join(" ")}`);
    return f;
  };
  for (const [lang, list] of Object.entries(FIXED)) {
    assert.equal(list.length, 10);
    await ask("", lang); // the search that reads the store; translations come with the next one
    for (const [q, kind, id] of list) {
      const f = await ask(q, lang);
      const g = f.groups[0];
      if (g?.kind !== kind || !(g.rows[0].id === id || g.rows[0].id.endsWith(`:${id}`))) bad.push(`${lang} "${q}": ${g?.kind} ${g?.rows[0].id} (${g?.rows[0].title}), not ${kind} ${id}`);
    }
  }
  assert.deepEqual(bad, [], "the right first result");
  assert.deepEqual(sent, [], "a search sends at most one command");
  assert.equal(asked.filter((u) => /vndirect/.test(u)).length, 1, "a list that did not come is asked for once in five minutes, not at every search");
  // Instances of the same minute share nothing: also the very first search of a new one is one command.
  clearCorpus();
  const s = snap();
  await find({ q: "whale", lang: "fr" });
  assert.equal(since(s).total, 1);

  /* ---------------- wrong letters, nothing found, filters */
  const near = await ask("vinamik", "en");
  assert.ok(near.near, "the reader is told that this is only close");
  const none = await ask("zzqqxx", "en");
  assert.deepEqual([none.groups, none.near, none.stored], [[], false, true]);
  assert.ok(none.looked.word >= 60 && none.looked.company > 80 && none.looked.story === 3 && none.looked.headline === 1 && none.looked.page > 5 && none.looked.calendar > 5, `what was searched, with real counts: ${JSON.stringify(none.looked)}`);
  const far = await ask("vietcommbamk", "en");
  assert.ok(!far.groups.length && far.closest.some((r) => r.hit?.symbol === "VCB.VN"), "two wrong letters: offered, not claimed");
  const stories = (f: Awaited<ReturnType<typeof ask>>) => f.groups.filter((g) => g.kind === "story" || g.kind === "headline").flatMap((g) => g.rows.map((r) => r.id));
  assert.deepEqual(stories(await ask("crude", "en")), ["world:oil"]);
  assert.deepEqual(stories(await ask("crude", "en", { days: 1 })), [], "the last 24 hours");
  assert.deepEqual(stories(await ask("crude", "en", { days: 7 })), ["world:oil"]);
  assert.deepEqual(stories(await ask("whale", "en", { section: "us" })), []);
  assert.equal(stories(await ask("whale", "en", { section: "vn" })).length, 1);
  assert.equal(stories(await ask("whale", "en")).length, 1, "one title once, although two sections had it");
  const opens = async (at: string) => (await find({ q: "crude", lang: "en" }, new Date(at))).groups.find((g) => g.kind === "story")!.rows[0].href;
  assert.equal(await opens("2026-12-24T05:00:00Z"), "/s/world/oil?lang=en", "a story card is kept for three days");
  assert.equal(await opens("2026-12-25T05:00:00Z"), `/day/${MON}?lang=en#world-oil`, "later it opens on its day, at its place");
  clearCorpus();
  await ask("", "en");
  // The Vietnamese words of an English headline find it.
  await ask("", "vi");
  assert.ok(stories(await ask("tàu chở dầu", "vi")).includes("tanker"));

  // A misspelled name still opens its company on a day when the news is full of it (V_61: Enter opened an article).
  await setJSON(newsKey("vn"), { at: "2026-12-24T04:50:00Z", items: [{ id: "vnm", title: "Vinamilk names a new chair", link: "https://example.com/vnm", source: "VnExpress", publishedAt: "2026-12-24T04:40:00Z" }] });
  clearCorpus();
  await ask("", "en");
  const famous = await ask("vinamik", "en");
  assert.ok(famous.near && stories(famous).includes("vnm"), "the headline is found too");
  assert.deepEqual([famous.groups[0].kind, famous.groups[0].rows[0].id], ["company", "VNM.VN"], "and stands below the company");
  assert.equal((await ask("vinamilk", "en")).groups[0].kind, "company");

  /* ---------------- nothing stored: said plainly, the rest still works */
  for (const k of [...db.keys()]) if (k.startsWith("said:")) db.delete(k);
  clearCorpus();
  const empty = await ask("crude", "en");
  assert.equal(empty.stored, false);
  assert.equal((await ask("inflation", "en")).groups[0].kind, "word");

  /* ---------------- the address: a POST, a limit on size, nothing typed in a URL, the store or the log */
  const route = await import("../../src/app/api/search/route");
  assert.ok(!("GET" in route), "a GET would put the words in addresses, and those are logged");
  const post = (body: unknown, ip = "9.9.8.1") => route.POST(new Request("http://x.test/api/search", { method: "POST", headers: { "x-real-ip": ip }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  written.length = 0;
  const res = await post({ q: "my secret plan", lang: "en" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.equal((await post("{")).status, 400);
  assert.equal((await post({ q: 5 })).status, 400);
  assert.ok((await post({ q: "x".repeat(5000), lang: "en" })).status >= 400);
  assert.ok(![...db].some(([k, v]) => /secret plan/i.test(k + v.v)), "not stored");
  assert.ok(!written.some((l) => /secret plan/i.test(l)), "not logged");
  const { readSearch, searchPath } = await import("../../src/lib/find/path");
  const link = new URL(searchPath("lãi suất", "vi", { section: "vn", days: 7 }), "https://x.test");
  assert.equal(link.search, "?lang=vi", "a server sees the language only");
  assert.deepEqual(readSearch(link.search, link.hash), { q: "lãi suất", market: "vn", days: 7 });
  assert.equal(readSearch("?q=oil&lang=en", "").q, "oil", "somebody's plain link opens too");
  assert.match(readFileSync("src/components/visits.tsx", "utf8"), /split\(\/\[\?#\]\/\)\[0\]/, "the page count gets no words either");
  // A sentence stays here; a name goes to the stock searches.
  asked.length = 0;
  await ask("what should I do with my money now", "en");
  assert.ok(!asked.some((u) => /should/.test(u)));

  /* ---------------- one day: its moves, what came later, a day to come */
  const { moveOf, laterOf, dayAsked, oldDay, clearOldDays } = await import("../../src/lib/old-day/read");
  const rows: [string, number][] = [["2026-12-18", 100], ["2026-12-21", 102], ["2026-12-22", 101], ["2026-12-23", 104.04]];
  const m = moveOf("us", rows, MON);
  assert.deepEqual([m.day!.toFixed(2), m.since!.toFixed(2), m.until], ["2.00", "2.00", "2026-12-23"]);
  const sunday = moveOf("us", rows, "2026-12-20");
  assert.deepEqual([sunday.day, sunday.shut, sunday.since!.toFixed(2)], [undefined, true, "4.04"], "a day without trading has no move of its own");
  assert.deepEqual(moveOf("us", rows, "2026-12-23").since, undefined, "the newest close has nothing after it");
  assert.deepEqual(moveOf("us", rows, "2026-12-24"), { id: "us" }, "no close yet: no number");
  assert.deepEqual(moveOf("us", rows, "2026-01-01"), { id: "us" });
  // Inside a session today's price is no close; the finished session of a quote is, when the table is a day late.
  const { finished } = await import("../../src/lib/today/read");
  const quote = [{ symbol: "^GSPC", basis: "level", session: "2026-12-23", price: 104.04 }] as never;
  assert.deepEqual(finished("vn", [["2026-12-23", 1], ["2026-12-24", 2]], null, new Date("2026-12-24T05:00:00Z")).map(([d]) => d), ["2026-12-23"]);
  assert.deepEqual(finished("us", rows.slice(0, 3), quote, new Date("2026-12-24T05:00:00Z")).at(-1), ["2026-12-23", 104.04]);
  const day = (what: string, lang = "en") => ({ lang, at: "x", stories: [{ id: "a", title: "A", what, outlets: [], symbols: [], at: "x" }] });
  assert.deepEqual(laterOf(day("one"), [{ date: "2026-12-22", day: day("two") }, { date: "2026-12-23", day: day("two") }]), { a: { date: "2026-12-22", text: "two", lang: "en" } }, "the day it was first said");
  assert.deepEqual(laterOf(day("one"), [{ date: "2026-12-22", day: day("one") }, { date: "2026-12-23", day: day("hai", "vi") }]), {}, "no repeat, and not in another language");
  assert.equal(dayAsked("2026-13-45"), null);
  assert.equal(dayAsked("2020-01-01"), null);
  assert.equal(dayAsked("world"), null);
  await said.keepSaid("digest:world:en", digest("2026-12-21T19:00:00Z", [WHALE]));
  clearOldDays();
  const costs = snap();
  const d = (await oldDay(MON, "en"))!;
  assert.deepEqual(d.said.map((x) => [x.section, x.day.stories.length]), [["world", 1]]);
  assert.deepEqual(d.moves, [], "closes that did not come are left out");
  assert.equal([...since(costs).counts].filter(([k]) => k.startsWith("MGET")).length, 1, `the day itself is one command: ${[...since(costs).counts].join(" ")}`);
  const again = snap();
  await oldDay(MON, "en");
  assert.equal(since(again).total, 0, "then five minutes nothing");
  await oldDay("2026-12-18", "de");
  assert.equal(since(again).total, 1, "another day shares the closes");
  const xmas = (await oldDay("2026-12-25", "en"))!;
  assert.ok(xmas.ahead && xmas.shut.some((x) => x.id === "us") && !xmas.shut.some((x) => x.id === "vn"));

  /* ---------------- both word lists are whole */
  const { DAY_WORDS } = await import("../../src/lib/old-day/words");
  for (const [lang, w] of Object.entries(DAY_WORDS)) for (const [k, v] of Object.entries(w)) for (const v0 of (DAY_WORDS.en as Record<string, string>)[k].match(/\{\w\}/g) ?? []) assert.ok(v.includes(v0), `${lang} ${k} lost ${v0}`);
  console.log("FIND OK");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.stderr.write(`${e?.stack ?? e}\n`);
  process.exit(1);
});
