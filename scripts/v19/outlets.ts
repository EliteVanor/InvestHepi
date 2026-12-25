/** V_48: `/outlets` counts stories per outlet, from the days that are kept anyway. */
import assert from "node:assert/strict";
import { fakeFetch, installClock, simEnv, since, snap } from "../redis-sim";
import type { SaidDay } from "../../src/lib/said";

simEnv();
installClock("2026-12-24T12:00:00Z");
let refusing = false;
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => (refusing ? Response.json({ error: "ERR max requests limit exceeded" }, { status: 400 }) : fakeFetch(u, init))) as typeof fetch;

(async () => {
  const { countOutlets, loadOutlets, OUTLET_DAYS } = await import("../../src/lib/outlets");
  const { setJSON } = await import("../../src/lib/store");
  const { resetStoryPages } = await import("../../src/lib/stories/page");
  const day = (...stories: [string, string[]][]): SaidDay => ({ lang: "en", at: "2026-12-24T10:00:00Z", stories: stories.map(([id, outlets]) => ({ id, title: id, outlets, symbols: [], at: "2026-12-24T10:00:00Z" })) });
  const days = [
    { section: "world" as const, date: "2026-12-24", day: day(["oil", ["Reuters", "AP"]], ["whale", ["BBC"]]) },
    { section: "world" as const, date: "2026-12-23", day: day(["oil", ["Reuters"]]) },
    { section: "us" as const, date: "2026-12-24", day: day(["oil", ["Reuters", "Reuters", " "]]) },
    { section: "vn" as const, date: "2026-12-24", day: null },
  ];
  const list = countOutlets(days);
  assert.deepEqual(list.map((o) => [o.name, o.stories.length, o.alone]), [["Reuters", 2, 1], ["AP", 1, 0], ["BBC", 1, 1]], "a story of two days counts once, as it was last; the same id in another section is another story");
  assert.deepEqual(list[0].sections, [{ section: "world", n: 1 }, { section: "us", n: 1 }]);

  assert.deepEqual(await loadOutlets(Date.now()), [], "nothing kept yet");
  resetStoryPages();
  await setJSON("said:world:2026-12-24", days[0].day);
  await setJSON(`said:world:${new Date(Date.now() - OUTLET_DAYS * 864e5).toISOString().slice(0, 10)}`, day(["old", ["CNBC"]]));
  const s = snap();
  assert.deepEqual((await loadOutlets(Date.now()))?.map((o) => o.name), ["AP", "BBC", "Reuters"], "older days are left out");
  await loadOutlets(Date.now());
  assert.equal(since(s).total, 1, "one command, then nothing for five minutes");
  resetStoryPages();
  refusing = true;
  assert.equal(await loadOutlets(Date.now()), null, "a refusal is not an empty week");
  console.log("v48 outlets OK");
  process.exit(0);
})();
