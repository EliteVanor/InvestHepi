/** V_48: a correction from end to end: a run that changes a figure, the list, the owner's own words, what a reader gets and what it costs. No network. */
import assert from "node:assert/strict";
import { clock, fakeFetch, installClock, simEnv, since, snap } from "../redis-sim";

simEnv();
Object.assign(process.env, { AUTH_SECRET: "test-secret", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "g", OWNER_EMAIL: "owner@example.com", APP_URL: "https://invest.example.app" });
installClock("2026-12-24T08:00:00Z");
let reply: Record<string, unknown> = {};
let refusing = false;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u);
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }], usage: { total_tokens: 100 } });
  if (refusing) return Response.json({ error: "ERR max requests limit exceeded" }, { status: 400 });
  return fakeFetch(u, init);
}) as typeof fetch;

(async () => {
  const { runStories } = await import("../../src/lib/stories/job");
  const { loadCorrections } = await import("../../src/lib/stories/corrections");
  const { changedFigure, addFixes, layFixes, withFixes } = await import("../../src/lib/stories/fixes");
  const { readStory, resetStoryPages } = await import("../../src/lib/stories/page");
  const { setJSON } = await import("../../src/lib/store");
  const { loadDigest } = await import("../../src/lib/briefings");
  const { setSessionResolver } = await import("../../src/lib/users");
  const route = await import("../../src/app/api/corrections/route");
  const item = (id: string, source: string, title: string) => ({ id, source, title, link: `https://${id}.test/a`, publishedAt: new Date(clock.ms - 3600_000).toISOString() });
  const run = (headlines: ReturnType<typeof item>[]) => runStories("us", { section: "us", headlines, route: "shared", now: new Date(clock.ms), market: { quotes: [] }, calendar: [] } as never);
  const say = (what: string, over = {}) => ({ big_picture: ["A day."], stories: [{ story: "S1", title: "Bus crash in Peru", what, why: "Roads there are dangerous [aa1aa].", markets: [], world: "", past_id: null, different: "", concepts: [], source_ids: ["aa1aa"], importance: 4, ...over }], movers: [], watch: [] });

  /* ---- the list and the card, by hand (V_56) */
  type Entry = Parameters<typeof addFixes>[1][number];
  const e = (id: string, at: string, by: "ai" | "code" | "person" = "person", section = "us") => ({ section, id, at, by, text: `${id} ${at}` }) as unknown as Entry;
  const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}T00:00:00.000Z`;
  const kept = [e("a", day(3)), e("b", day(2)), e("old", "2026-11-20T00:00:00.000Z")];
  const joined = addFixes(kept, [e("a", day(3)), e("a", day(4)), e("a", day(3), "ai"), e("a", day(3), "person", "vn")], new Date(day(24)));
  assert.deepEqual(joined.map((x) => [x.section, x.id, x.at.slice(8, 10), x.by]), [["us", "a", "04", "person"], ["us", "a", "03", "person"], ["us", "a", "03", "ai"], ["vn", "a", "03", "person"], ["us", "b", "02", "person"]], "newest first, the same entry once, nothing older than 30 days");
  const shown = layFixes([{ id: "a", fixes: [e("x", day(5), "code"), e("x", day(1))] }, { id: "z" }] as unknown as Parameters<typeof layFixes>[0], "us", joined);
  assert.deepEqual([shown[0].fixes!.map((f) => [f.at.slice(8, 10), f.by]), shown[1].fixes], [[["05", "code"], ["04", "person"], ["03", "person"]], undefined], "the owner's words replace the ones stored with the card");
  const c1 = { id: "s", explainedAt: day(1), what: "The fund lost 12 million dollars.", why: "" } as unknown as Parameters<typeof withFixes>[0];
  const c2 = { ...c1, explainedAt: day(2) };
  assert.equal(withFixes(c2, c1, "It was 15.").fix?.text, "It was 15.");
  for (const before of [undefined, { ...c1, id: "other" }, c2, { ...c1, explainedAt: day(3) }]) assert.equal(withFixes(c2, before, "It was 15.").fix, null, "only against an older card of the same story");

  /* ---- a first card: sources, no correction */
  const first = [item("aa1aa", "Reuters", "Bus crash in southern Peru kills 15 people"), item("bb2bb", "AP", "Southern Peru bus crash kills 15 people")];
  reply = say("A bus crash in Peru killed 15 people [aa1aa]. Rescue goes on [xx9xx].");
  const a = (await run(first)).cards[0];
  assert.equal(a.what, "A bus crash in Peru killed 15 people. Rescue goes on.");
  assert.deepEqual(a.cites, { refs: [{ id: "aa1aa", source: "Reuters", link: "https://aa1aa.test/a" }], what: [[0], []], why: [[0]] });
  assert.equal(a.fixes, undefined);
  assert.equal(await loadCorrections(), null, "no change, no write");

  /* ---- thirteen hours later the figure is another one, and one outlet still has the old one */
  clock.ms += 13 * 3600_000;
  const later = [...first, item("cc3cc", "BBC", "Bus crash in southern Peru kills 12 people")];
  reply = say("A bus crash in Peru killed 12 people [cc3cc].");
  const b = (await run(later)).cards[0];
  assert.equal(b.id, a.id);
  assert.deepEqual(b.fixes?.map((f) => [f.by, f.was, f.now]), [["code", "Peru killed 15 people", "Peru killed 12 people"]]);
  assert.deepEqual(new Set(b.differ?.map((d) => d.words.match(/\d+/)![0])), new Set(["12", "15"]), "and the reports differ");
  assert.equal((await loadCorrections())?.length, 1);

  /* ---- the model says that we were wrong; a figure from nowhere is not believed */
  clock.ms += 13 * 3600_000;
  reply = say("A bus crash in Peru killed 12 people [cc3cc].", { correction: "We said that 15 people died; the reports now say 12." });
  const c = (await run(later)).cards[0];
  assert.equal(c.fixes?.[0].by, "ai");
  assert.equal(c.fixes?.length, 2);
  clock.ms += 13 * 3600_000;
  reply = say("A bus crash in Peru killed 12 people [cc3cc].", { correction: "We said that 77 people died." });
  assert.equal((await run(later)).cards[0].fixes?.length, 2, "a correction with an untraceable figure is dropped");

  /* ---- a toll that grows is news, not a correction of ours */
  const says = (what: string) => ({ what, why: "" });
  assert.equal(changedFigure(says("A bus crash in Peru killed 12 people."), says("A bus crash in Peru killed 15 people.")), null, "more dead");
  assert.ok(changedFigure(says("A bus crash in Peru killed 15 people."), says("A bus crash in Peru killed 12 people.")), "fewer dead");
  assert.equal(changedFigure(says("After the storm 40 people are missing in Peru."), says("After the storm 11 people are missing in Peru.")), null, "missing people are found");

  /* ---- the owner's own words: the owner only, checked, on every way to the card */
  const post = (body: unknown) => route.POST(new Request("https://x/api/corrections", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
  const good = { section: "us", storyId: c.id, title: c.title, text: "The crash was in Bolivia.", lang: "en" };
  setSessionResolver(async () => null as never);
  assert.equal((await post(good)).status, 401);
  setSessionResolver(async () => ({ user: { email: "reader@example.com", name: "R" } }) as never);
  assert.equal((await post(good)).status, 403);
  setSessionResolver(async () => ({ user: { email: "owner@example.com", name: "O" } }) as never);
  for (const bad of [{ ...good, section: "interests" }, { ...good, storyId: "../x" }, { ...good, text: " " }, { ...good, lang: "xx" }, null]) assert.equal((await post(bad)).status, 400);
  assert.equal((await loadCorrections())?.length, 2, "nothing was written by a refused request");
  await readStory("us", c.id, "en", clock.ms); // kept 5 minutes on this instance
  assert.equal((await post(good)).status, 200);
  assert.equal((await loadCorrections())?.length, 3);
  const page = await readStory("us", c.id, "en", clock.ms);
  assert.equal(page.kind === "ok" && page.view.card.fixes?.[0].text, "The crash was in Bolivia.", "on the story's page at once");
  await setJSON("digest:us:en", { section: "us", language: "en", generatedAt: new Date(clock.ms).toISOString(), stories: [c], news: [], quotes: [], analysis: { headline: "x" }, provider: "g" });
  assert.equal((await loadDigest("us", undefined, "en"))?.stories?.[0].fixes?.[0].by, "person", "in the briefing");

  /* ---- a story page costs one command, with the corrections */
  resetStoryPages();
  await setJSON("digest:us:en", { section: "us", language: "en", generatedAt: new Date(clock.ms).toISOString(), stories: [], news: [], quotes: [], analysis: { headline: "x" }, provider: "g" });
  const { withMemo } = await import("../../src/lib/store");
  await withMemo(() => readStory("us", "nobody", "en", clock.ms));
  const s = snap();
  await withMemo(() => readStory("us", c.id, "en", clock.ms));
  assert.equal(since(s).total, 1);

  /* ---- the database refuses: the owner hears it, the reader keeps the page */
  const had = JSON.stringify(await loadCorrections());
  const { resetStoreGuard } = await import("../../src/lib/store");
  resetStoreGuard(); // a server that has just started remembers no list
  refusing = true;
  assert.equal((await post(good)).status, 503);
  // Ten seconds later the database is back: writes get through again, reads still rest until the minute is over.
  refusing = false;
  clock.ms += 10_000;
  assert.equal((await post(good)).status, 503, "the list could not be read, so it must not be written");
  assert.equal(JSON.stringify(await loadCorrections()), had, "nothing was lost");
  assert.equal((await post(good)).status, 200, "the next try works at once");
  console.log("v48 corrections OK");
  process.exit(0);
})();
