/**
 * V_46: the script in the page's head cannot import the app's rules, so it repeats them. This runs it and compares: the look
 * (theme, size, contrast, reading mode, saving data), and which briefing it asks for before the app is here.
 */
import assert from "node:assert/strict";
import { firstScript, lookScript } from "../../src/lib/head-script";
import { LANGUAGES } from "../../src/lib/languages";
import { SAVER_KEY, SAVER_SLOWER, saving, setSaving, slower } from "../../src/lib/saver";

const g = globalThis as unknown as Record<string, unknown>;
const stored = new Map<string, string>();
const attrs = new Map<string, string>();
let accounts = true;
const root = {
  setAttribute: (k: string, v: string) => void attrs.set(k, v),
  removeAttribute: (k: string) => void attrs.delete(k),
  hasAttribute: (k: string) => (k === "data-accounts" ? accounts : attrs.has(k)),
  getAttribute: (k: string) => attrs.get(k) ?? null,
};
g.localStorage = { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) };
g.document = { documentElement: root, querySelector: () => null, addEventListener: () => {} };
g.matchMedia = () => ({ matches: false });
const device = (nav: { language?: string; connection?: { saveData?: boolean } }) => Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
const run = (script: string, at: { pathname: string; search: string } = { pathname: "/", search: "" }, fetcher?: (u: string) => Promise<unknown>) => {
  const window: Record<string, unknown> = { fetch: fetcher };
  new Function("window", "location", "fetch", script)(window, at, fetcher);
  return window;
};
const look = (o: Record<string, unknown>, nav: Parameters<typeof device>[0] = {}) => {
  stored.clear();
  attrs.clear();
  for (const [k, v] of Object.entries(o)) stored.set(k, JSON.stringify(v));
  device(nav);
  run(lookScript);
  return Object.fromEntries(attrs);
};

(async () => {
  /* ---- the look */
  accounts = false;
  assert.deepEqual(look({}), {}, "a first visit on an ordinary device");
  assert.deepEqual(look({ "ih-theme": "dark", "ih-size": "largest", "ih-contrast": "more", "ih-mode": "calm", [SAVER_KEY]: "on" }), { "data-theme": "dark", "data-size": "largest", "data-contrast": "more", "data-mode": "calm", "data-saver": "" });
  assert.deepEqual(look({ "ih-theme": "pink", "ih-size": 7, "ih-mode": null }), {}, "nonsense in the storage");
  assert.deepEqual(look({}, { connection: { saveData: true } }), { "data-saver": "" }, "the device saves data, so does the page");
  assert.deepEqual(look({ [SAVER_KEY]: "off" }, { connection: { saveData: true } }), {}, "the reader's own choice wins");
  assert.deepEqual(look({}, { connection: {} }), {});
  // The columns of a wide screen before the app is here: a visitor of an app with accounts has no Ask AI panel.
  const columns = (o: Record<string, string>, withAccounts: boolean) => {
    accounts = withAccounts;
    stored.clear();
    attrs.clear();
    for (const [k, v] of Object.entries(o)) stored.set(k, v);
    run(lookScript);
    return [attrs.get("data-side"), attrs.get("data-dock")];
  };
  assert.deepEqual(columns({ "ih-side": "rail", "ih-dock": "closed" }, false), ["rail", "closed"]);
  assert.deepEqual(columns({ "ih-side": "open", "ih-dock": "open" }, false), [undefined, undefined]);
  assert.deepEqual(columns({ "ih-in": "1", "ih-dock": "closed" }, true), [undefined, "closed"]);
  assert.deepEqual(columns({ "ih-dock": "closed" }, true), [undefined, "none"]);

  /* ---- the choice in Settings, read by everything that asks again and again */
  attrs.clear();
  assert.equal(slower(60_000), 60_000);
  setSaving(true);
  assert.ok(saving() && slower(60_000) === 60_000 * SAVER_SLOWER && stored.get(SAVER_KEY) === '"on"');
  setSaving(false);
  assert.ok(!saving() && stored.get(SAVER_KEY) === '"off"', "off is kept, or the device would switch it on again");

  accounts = true;
  /* ---- the first request: the section and language the app itself would open on, or none */
  const { landingTab } = await import("../../src/components/shell/hooks");
  const { askedInHead, startLang } = await import("../../src/components/prefs");
  let asked: string[] = [];
  const fetcher = async (u: string) => (asked.push(u), new Response("{}"));
  let checked = 0;
  for (const lang of [undefined, "xx", ...LANGUAGES.map((l) => l.code)])
    for (const device_ of ["vi-VN", "de", "pt-BR", ""])
      for (const tab of [null, "interests", "world", "us", "vn", "nonsense"])
        for (const signedIn of [false, true]) {
          stored.clear();
          if (lang) stored.set("ih-lang", JSON.stringify(lang));
          if (tab) stored.set("ih-tab", tab);
          if (signedIn) stored.set("ih-in", "1");
          device({ language: device_ });
          asked = [];
          run(firstScript, undefined, fetcher);
          const want = landingTab(startLang()).tab;
          assert.deepEqual(asked, want === "interests" ? [] : [`/api/digest?section=${want}&lang=${startLang()}`], JSON.stringify({ lang, device_, tab, signedIn }));
          checked++;
        }
  assert.equal(checked, 10 * 4 * 6 * 2);
  asked = [];
  run(firstScript, { pathname: "/learn", search: "" }, fetcher);
  run(firstScript, { pathname: "/", search: "?s=us&story=x" }, fetcher);
  assert.deepEqual(asked, [], "another page, or a link to one story in another section");

  /* ---- the app takes that answer once, for that address only, and asks itself when it failed */
  stored.clear();
  device({ language: "vi" });
  g.window = run(firstScript, undefined, fetcher);
  const u = "/api/digest?section=vn&lang=vi";
  assert.equal(await askedInHead("/api/digest?section=us&lang=vi"), undefined);
  assert.equal(await askedInHead(u, { method: "POST" }), undefined);
  assert.equal((await askedInHead(u))?.status, 200);
  assert.equal(await askedInHead(u), undefined, "the next time is a new request");
  g.window = run(firstScript, undefined, async () => new Response("", { status: 503 }));
  assert.equal(await askedInHead(u), undefined, "an error is not an answer");
  g.window = run(firstScript, undefined, async () => Promise.reject(new Error("no network")));
  assert.equal(await askedInHead(u), undefined);
  console.log("HEAD SCRIPT OK");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
