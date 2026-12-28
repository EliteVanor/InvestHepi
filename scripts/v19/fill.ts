/**
 * V_54: a briefing with few AI cards is filled with plain stories, marked as not written by AI, and says what became of its cards. On Dec 26
 * 2026 the Vietnam briefing had one card and the US one two, and nothing told whether the model or the number check was the reason.
 */
import assert from "node:assert/strict";
import { fakeFetch, installClock, simEnv } from "../redis-sim";
import { makeT } from "../../src/lib/i18n";
import { dayItems } from "../../src/lib/play-queue";
import { CALM_STORIES } from "../../src/lib/reading";
import { mergeSaid, saidFrom } from "../../src/lib/said";
import { toSaved } from "../../src/lib/saved-stories";
import { clusterStories, relatedStories } from "../../src/lib/stories/cluster";
import { followFrom } from "../../src/lib/stories/follow-match";
import { FEW_CARDS, fillStories, FULL_BRIEFING } from "../../src/lib/stories/plain";
import { fillOf, isPlain } from "../../src/lib/stories/view";
import { headlineSlots } from "../../src/lib/translate";
import type { Digest, NewsItem } from "../../src/lib/types";

installClock("2026-12-26T08:25:00Z");
simEnv();
/** How many of its cards the model writes, and what it does to them. */
let most = 99;
let spoil: ((s: { what: string; source_ids: string[] }, i: number) => void) | null = null;
let ai = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const r = await fakeFetch(input, init);
  if (!/api\.groq\.com|generativelanguage/.test(String(input instanceof Request ? input.url : input))) return r;
  ai++;
  const j = await r.json();
  const said = JSON.parse(j.choices[0].message.content);
  if (Array.isArray(said.stories)) {
    said.stories = said.stories.slice(0, most);
    if (spoil) said.stories.forEach(spoil);
    j.choices[0].message.content = JSON.stringify(said);
  }
  return new Response(JSON.stringify(j), { status: 200 });
}) as typeof fetch;

/* the rule */
const now = new Date("2026-12-26T08:25:00Z");
let n = 0;
const item = (source: string, title: string): NewsItem => ({ id: `n${++n}`, source, title, link: `https://${source.toLowerCase()}.test/${n}`, publishedAt: new Date(now.getTime() - ++n * 60_000).toISOString() });
const titles = [
  "Finland says object it shot down was a Russian cruise missile", "Parts of Kyiv without water after Christmas ceasefire ends", "Retirement home fire kills residents in southern Brazil", "Senate passes budget bill after long night vote",
  "Regulators approve airline merger in Brussels", "Harvest fails across eastern Australia", "Nurses begin national strike in Portugal", "Tunnel under the Baltic opens to trains", "Volcano closes airports on Java", "Chile elects a new president",
];
const stories = clusterStories([...titles.map((t) => item("Reuters", t)), item("CNBC", titles[0]), item("AP", "Helsinki summons ambassador over the Russian missile that Finland shot down near its border on Wednesday")], null, now);
const card = (title: string) => ({ memberIds: stories.find((s) => s.members.some((m) => m.title === title))!.members.map((m) => m.id) });
const one = fillStories(stories, [card(titles[0])], []);
assert.equal(one.length, FULL_BRIEFING - 1, "a full briefing's worth of stories");
assert.ok(relatedStories(stories.find((s) => s.members[0].title === titles[0])!, stories.find((s) => s.members[0].source === "AP")!), "the test has a second story on the card's subject");
assert.ok(!one.some((s) => /Finland/.test(s.title)), "neither the card's story again nor another one on its subject");
assert.equal(fillStories(stories, titles.slice(1, FEW_CARDS).map(card), []).length, FULL_BRIEFING - (FEW_CARDS - 1));
assert.deepEqual(fillStories(stories, titles.slice(1, FEW_CARDS + 1).map(card), []), [], "cards enough: as before");
assert.equal(fillStories(stories, [], []).length, FULL_BRIEFING, "no card at all: the big picture does not stand alone");
assert.deepEqual(fillStories(stories, [card(titles[0])], [], [], true), [], "My Interests: only stories a followed interest is in");

(async () => {
  const { buildAlone } = await import("../../src/lib/pipeline");
  const { leaveNoTrace } = await import("../../src/lib/store");
  // As spare-write.ts runs it: nothing is kept from one run to the next.
  const build = () => leaveNoTrace(() => true, () => buildAlone("world", now)) as Promise<Digest>;
  const t = makeT("en");

  /* the whole path: the model writes two cards */
  most = 2;
  const d = await build();
  assert.equal(ai, 1, "no request more than before");
  assert.equal(d.stories!.length, 2);
  const fill = d.plainStories!;
  assert.equal(fill.length, FULL_BRIEFING - 2);
  assert.ok(!isPlain(d), "it is still an AI briefing");
  const inCards = new Set(d.stories!.flatMap((c) => c.memberIds));
  for (const s of fill) assert.ok(d.news.some((x) => x.id === s.headId) && !inCards.has(s.headId), "a headline of the briefing that no card has");
  assert.deepEqual({ ...d.made, offered: 0 }, { offered: 0, written: 2, noSource: 0, cut: 0, numbers: [] });
  assert.ok(d.made!.offered >= 7);

  /* every place that shows, reads or keeps the day's stories has them */
  const src = { digest: d, lang: "en", top: ["x"], topLang: "en" };
  assert.deepEqual(dayItems({ ...src, reading: "quick" }, t).slice(1).map((i) => i.id), [...d.stories!, ...fill].map((s) => s.id), "read aloud in the order of the page");
  assert.equal(dayItems({ ...src, reading: "calm" }, t).length - 1, CALM_STORIES);
  assert.deepEqual([fillOf(d, false).length, fillOf(d, true).length], [fill.length, CALM_STORIES - 2]);
  assert.deepEqual(saidFrom(d).stories.map((s) => !!s.what), [true, true, ...fill.map(() => false)], "the day's page keeps them, without words by AI");
  const morning = saidFrom(d);
  const later = { ...morning, at: "2026-12-26T14:25:00.000Z", stories: morning.stories.map(({ what: _, why: __, ...s }) => s) };
  assert.deepEqual(mergeSaid(morning, later).stories.map((s) => s.what), morning.stories.map((s) => s.what), "a later headline does not take the morning's explanation away");
  assert.equal(toSaved(d, fill[0].id, now)?.title, fill[0].title);
  assert.ok(followFrom(d, fill[0].id) && followFrom(d, d.stories![0].id), "both kinds can be followed");
  const last = { ...item("AP", "Ein Titel ganz unten"), title: "A headline far down the list" };
  const slots = (heads: string[]) => headlineSlots([...d.news, last], d.analysis, "de", new Set(heads)).filter((s) => s.text === last.title).length;
  assert.deepEqual([slots([]), slots([last.id])], [0, 1], "its title is translated wherever it stands in the list");

  /* cards enough: nothing is added */
  most = 99;
  const full = await build();
  assert.ok(full.stories!.length >= FEW_CARDS && !("plainStories" in full));

  /* the count tells the number check from the model */
  spoil = (s, i) => {
    if (i === 0) s.what = "It rose 98,765 points. At the same time, bonds fell.";
    if (i === 1) s.source_ids = ["nobody"];
  };
  const cut = await build();
  assert.deepEqual([cut.made!.cut, cut.made!.noSource, cut.made!.numbers], [1, 1, ["98,765"]]);
  spoil = (s) => void (s.what = "It rose 98,765 points.");
  const none = await build();
  assert.equal(none.stories!.length, 0);
  assert.equal(none.plainStories!.length, FULL_BRIEFING, "every card cut: the page has its stories");
  assert.equal(none.made!.cut, none.made!.written);
  console.log("FILL OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
