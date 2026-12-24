/**
 * V_47 "Follow this story": the device's list and what the account accepts, how two lists join, recognizing a story without a thread
 * (the database refusing), what GET /api/follows answers and costs, the account's copy, and the 07:00 email that starts with what
 * changed. No network. `npx tsx scripts/v19test.ts follows`
 */
import assert from "node:assert/strict";
import { pinClock } from "../clock";
import { snap, since, fakeFetch, installClock, simEnv } from "../redis-sim";

simEnv();
Object.assign(process.env, { AUTH_SECRET: "test-secret", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "g", OWNER_EMAIL: "owner@example.com", RESEND_API_KEY: "re_test", APP_URL: "https://invest.example.app" });
void installClock;
pinClock("2026-12-23T12:05:00Z"); // Wednesday, 07:05 New York
let refusing = false;
const sent: { subject: string; html: string; text: string }[] = [];
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u);
  if (url.includes("api.resend.com")) {
    sent.push(JSON.parse(String(init?.body)));
    return Response.json({ id: "x" });
  }
  if (refusing) return Response.json({ error: "ERR max requests limit exceeded" }, { status: 400 });
  return fakeFetch(u, init);
}) as typeof fetch;

(async () => {
  const F = await import("../../src/lib/follows");
  const M = await import("../../src/lib/stories/follow-match");
  const T = await import("../../src/lib/stories/threads");
  const P = await import("../../src/lib/stories/page");
  const { signOf } = await import("../../src/lib/stories/thread");
  const { getJSON, setJSON } = await import("../../src/lib/store");
  const route = await import("../../src/app/api/follows/route");
  const settings = await import("../../src/app/api/settings/route");
  const mail = await import("../../src/lib/morning-mail");

  /* ---- the list */
  const f = (id: string, seen = "2026-12-20T00:00:00.000Z", section: "world" | "us" = "world") => ({ id, section, title: id, lang: "en", seen });
  let list = F.follow([], f("a"));
  list = F.follow(list, f("b"));
  assert.deepEqual(F.follow(list, f("a")).map((x) => x.id), ["a", "b"], "once each, the newest first");
  assert.deepEqual(F.follow(list, f("a", undefined, "us")).length, 3, "the same id in another section is another story");
  assert.equal(F.seenUpTo(list, "world:a", "2026-12-19T00:00:00.000Z"), list, "never seen backwards");
  assert.equal(F.seenUpTo(list, "world:a", "2026-12-21T00:00:00.000Z", "New")[1].title, "New");
  let many: typeof list = [];
  for (let i = 0; i < 25; i++) many = F.follow(many, f(`s${i}`));
  assert.equal(many.length, F.FOLLOW_MAX);
  assert.ok(F.isFollows(many) && !F.isFollows([...many, f("x")]), "and the account takes no more either");
  const joined = F.mergeFollows([f("a", "2026-12-21T00:00:00.000Z")], [f("a", "2026-12-22T00:00:00.000Z"), f("c")]);
  assert.deepEqual(joined.map((x) => [x.id, x.seen.slice(8, 10)]), [["a", "22"], ["c", "20"]]);
  for (const bad of [null, {}, [null], [{ ...f("a"), id: "../x" }], [{ ...f("a"), section: "interests" }], [{ ...f("a"), seen: "soon" }], [{ ...f("a"), title: "x".repeat(301) }], [{ ...f("a"), sign: { lang: "en", n: ["x".repeat(81)], w: [] } }], [{ ...f("a"), sign: { lang: "fr", n: [], w: [] } }]])
    assert.equal(F.isFollows(bad), false, JSON.stringify(bad)?.slice(0, 80));
  assert.deepEqual(Object.keys(F.cleanFollows([{ ...f("a"), extra: "x" } as never])[0]), ["id", "section", "title", "lang", "seen"]);

  /* ---- without a thread: recognized among the headlines on the page */
  const OLD = "Cohere and Aleph Alpha complete merger, target transatlantic sovereignty gains", NEW = "Cohere completes merger with Germany's Aleph Alpha to grow sovereign AI capacity";
  const plainDay = (id: string, title: string, at: string, shown?: string) =>
    ({ section: "world", generatedAt: at, language: "en", provider: "rules", quotes: [], news: [{ id: `n${id}`, title: shown ?? title, ...(shown ? { titleOrig: title } : {}), link: "https://e.example/1", source: "AP", publishedAt: at }], plainStories: [{ id, kind: "important", title, headId: `n${id}`, outlets: ["AP"], at, links: [{ source: "AP", title, link: "https://e.example/1", at }], symbols: [] }, { id: "zz", kind: "important", title: "Michigan sues TikTok over alleged deception", headId: "none", outlets: ["AP"], at, links: [], symbols: [] }], analysis: { headline: "", summary: [], events: [] } }) as never;
  const kept = M.followFrom(plainDay("p1", OLD, "2026-12-18T09:00:00.000Z", "Tiêu đề đã dịch"), "p1")!;
  assert.ok(F.isFollows([kept]) && kept.sign, "what the page writes is what the account takes");
  assert.equal(kept.title, "Tiêu đề đã dịch", "the title as the reader saw it, recognized by the words as published");
  assert.deepEqual(M.onScreen(plainDay("p9", NEW, "2026-12-22T09:00:00.000Z"), kept)?.id, "p9");
  assert.equal(M.onScreen({ ...(plainDay("p9", NEW, "2026-12-22T09:00:00.000Z") as object), section: "us" } as never, kept), null);
  assert.equal(M.onScreen(plainDay("p9", "Missouri attorney general sues TikTok over alleged harm to children", "2026-12-22T09:00:00.000Z"), kept), null, "another story is not it");
  assert.equal(M.followFrom(plainDay("p1", OLD, "2026-12-18T09:00:00.000Z"), "gone"), null);

  /* ---- with threads */
  const card = (id: string, at: string, title: string) => ({ id, scope: "world", kind: "important" as const, lang: "en", explainedAt: at, outletsAtExplain: 2, title, outlets: ["AP"], what: `${title} was the news of the day, with details. More.`, why: "Why.", markets: [], world: "", past: null, watch: "", concepts: [], memberIds: [] });
  const add = (file: Parameters<typeof T.addToThreads>[0], id: string, at: string, title: string) => T.addToThreads(file, [card(id, at, title)], new Map([[id, signOf([title])]]), new Date(at)).file;
  let file = add(null, "a", "2026-12-18T09:00:00.000Z", OLD);
  file = add(file, "b", "2026-12-23T09:00:00.000Z", NEW);
  await setJSON(T.threadsKey("world"), file);
  const get = async (q: string) => {
    const s = snap();
    const res = await route.GET(new Request(`http://x/api/follows?${q}`));
    return { status: res.status, body: (await res.json()) as { list: { key: string; steps: { id: string; href: string }[] }[]; down?: boolean }, n: since(s).total, cache: res.headers.get("cache-control") };
  };
  let r = await get("ids=world:a,world:b,world:never&lang=en");
  assert.deepEqual(r.body.list.map((x) => x.steps.map((s) => s.id)), [["a", "b"], ["a", "b"], []], "found by its first story and by any later one");
  assert.ok(r.n <= 3, `one read for the section: ${r.n}`);
  assert.equal((await get("ids=world:a,world:other1,world:other2&lang=en")).n, 0, "and none for the next reader in five minutes, whatever they follow");
  assert.ok(r.body.list[0].steps[1].href.startsWith("/s/world/b") && r.body.list[0].steps[0].href.startsWith("/day/2026-12-18"), "a deleted card leads to its day");
  assert.ok(r.cache?.includes("s-maxage"));
  for (const q of ["", "ids=", "ids=interests:a", "ids=world:..%2Fx", "ids=world:a:b"]) assert.equal((await get(q)).status, 400, q);
  assert.equal((await get(`ids=${Array.from({ length: 400 }, (_, i) => `world:x${i}`).join(",")}`)).body.list.length, F.FOLLOW_MAX);

  /* ---- the account's copy, and the email */
  const { setSessionResolver } = await import("../../src/lib/users");
  setSessionResolver(async () => ({ user: { email: "owner@example.com", name: "O" } }) as never);
  const put = (body: unknown) => settings.PUT(new Request("http://x/api/settings", { method: "PUT", body: JSON.stringify(body) }));
  assert.equal((await put({ follows: [{ id: "a" }] })).status, 400);
  assert.equal((await put({ follows: [{ ...f("a"), seen: "2026-12-18T09:00:00.000Z" }] })).status, 200);
  await put({ briefingLanguage: "en" });
  assert.equal((await getJSON<{ follows: unknown[] }>("settings"))!.follows.length, 1, "another setting saved later keeps it");
  await setJSON("alerts:settings", { enabled: true, email: "owner@example.com", morningBriefing: false, sections: { world: true, us: false, vn: false }, rules: [] });
  await setJSON("digest:world:en", { section: "world", language: "en", generatedAt: "2026-12-23T10:00:00Z", provider: "gemini:x", news: [], quotes: [], analysis: { headline: "Oil is quiet", mood: "mixed", summary: ["One."], events: [], outlook: [], movers: [] } });
  const settingsKept = await getJSON<Record<string, unknown>>("alerts:settings");
  const send = async (now: string) => {
    const n = sent.length;
    await setJSON(mail.SUBS_KEY, { owner: { zone: "America/New_York", kinds: ["world"] } });
    await setJSON(mail.SENT_KEY, {});
    await mail.runMorningMail(new Date(now));
    return sent.slice(n);
  };
  assert.ok(settingsKept);
  let m = await send("2026-12-23T12:05:00Z");
  assert.equal(m.length, 1, "one email");
  assert.ok(m[0].text.startsWith(`Stories you follow\n• ${NEW}`), m[0].text.slice(0, 200));
  assert.ok(m[0].html.includes("https://invest.example.app/s/world/b") && m[0].html.indexOf(NEW.split("'")[0]) < m[0].html.indexOf("Oil is quiet</div>"), "first, with its page");
  await put({ follows: [{ ...f("a"), seen: "2026-12-23T09:00:00.000Z" }] });
  m = await send("2026-12-23T12:06:00Z");
  assert.ok(m.length === 1 && !m[0].text.includes("Stories you follow"), "what the reader has seen on the page is not news");
  await put({ follows: [{ ...f("a"), seen: "2026-12-18T09:00:00.000Z" }] });
  m = await send("2026-12-28T12:06:00Z");
  assert.ok(m.length === 1 && !m[0].text.includes("Stories you follow"), "nor is a step from last week");

  /* ---- the store refusing */
  refusing = true;
  P.resetStoryPages();
  const quiet = console.error;
  console.error = () => {};
  r = await get("ids=us:a&lang=en");
  console.error = quiet;
  assert.ok(r.status === 200 && r.body.down === true && r.body.list[0].steps.length === 0 && !r.cache?.includes("s-maxage"), "says so, and nobody keeps that answer");
  const { looked } = await import("../../src/lib/stories/follow-match");
  const down = { list: [{ key: "us:a", steps: [] }], down: true };
  assert.deepEqual([looked(null, "us:a", true), looked(down, "us:a", false), looked(down, "us:a", true), looked({ list: down.list }, "us:a", false)], [false, false, true, true], '"Nothing new" only where somebody could look');
  console.log("FOLLOWS OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
