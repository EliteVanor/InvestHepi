/**
 * V_62: who may read and write what, on every address of the API. Each route and method stands in the list below with who it is for, and a
 * new one without a line fails. One reader's own things (words, holdings, chats, address, briefing) are planted, then every address is asked by
 * a visitor, by another reader and by the owner: none of it may come back to them, and nothing they send may change it.
 * Then the same for an install with a password: nothing without it, and a guest never sees what the owner holds.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import React from "react";
import { db, installClock, simEnv } from "../redis-sim";

installClock("2026-12-16T14:00:00Z");
simEnv();
Object.assign(globalThis, { React }); // the picture routes
Object.assign(process.env, { AUTH_SECRET: "s", AUTH_GOOGLE_ID: "g", AUTH_GOOGLE_SECRET: "s", OWNER_EMAIL: "owner@example.com", CALLER_PER_MIN: "100000", CALLER_PER_DAY: "100000", PRICE_IP_PER_MIN: "100000" });
const quiet = console.error;
console.error = () => {};

type Who = "visitor" | "other" | "owner";
/** `all`: anybody reads. `account`: signed in, about their own things. `owner`: the owner alone. `clock`: whoever knows the scheduler's secret. */
type For = "all" | "account" | "owner" | "clock";
interface Line {
  for: For;
  /** Questions to ask, so that the route gets to its answer. */
  ask?: string[];
  body?: unknown;
}
const S = ["interests", "world", "us", "vn"];
const each = (more = "") => S.map((s) => `?section=${s}${more}`);
const LIST: Record<string, Line> = {
  "alerts GET": { for: "account" },
  "alerts PUT": { for: "account", body: {} },
  "alerts PATCH": { for: "account", body: { section: "vn", on: true } },
  "alerts/test POST": { for: "account" },
  "ask POST": { for: "account", body: { question: "what do I hold?", chatId: "chat-abc-1" } },
  "calendar GET": { for: "all", ask: ["", ...each()] },
  "calendar/ics GET": { for: "all", ask: ["", ...each()] },
  "chart GET": { for: "all", ask: ["?symbol=SPY&range=1d"] },
  "chats GET": { for: "account", ask: ["", "?id=chat-abc-1"] },
  "chats DELETE": { for: "account", ask: ["?id=chat-abc-1"] },
  "concepts GET": { for: "all", ask: ["?slugs=inflation&lang=en"] },
  "corrections POST": { for: "owner", body: { section: "world", storyId: "abcdef123456", title: "A title", text: "This is what was wrong with it.", lang: "en" } },
  "cron/tick GET": { for: "clock" },
  "cron/tick POST": { for: "clock" },
  "day GET": { for: "all", ask: ["?market=vn"] },
  "digest GET": { for: "all", ask: ["", ...each("&lang=en"), ...each("&variant=rules"), "?section=interests&at=20261216"] },
  "follows GET": { for: "all", ask: ["?ids=world:abcdef123456"] },
  "history GET": { for: "all", ask: ["", ...each()] },
  "home GET": { for: "all", ask: ["?market=jp"] },
  "home/ics GET": { for: "all", ask: ["?market=jp"] },
  "interests GET": { for: "all" },
  "interests PUT": { for: "account", body: {} },
  "long GET": { for: "all", ask: ["?series=gold"] },
  "me GET": { for: "all" },
  "news GET": { for: "all", ask: ["", ...each(), ...each("&lang=vi"), "?section=interests&ids=1"] },
  "portfolio GET": { for: "account" },
  "portfolio PUT": { for: "account", body: {} },
  "predictions GET": { for: "all", ask: ["", ...each(), ...each("&inputs=1")] },
  "quotes GET": { for: "all", ask: ["?symbols=SPY"] },
  "refresh POST": { for: "account", ask: ["?section=nothing"] },
  "report POST": { for: "all", body: { section: "world", storyId: "abcdef123456", title: "T", kind: "fact", lang: "en" } },
  "safe/image GET": { for: "all" },
  "search POST": { for: "all", body: { q: "gold", lang: "en" } },
  "settings GET": { for: "all" },
  "settings PUT": { for: "account", body: {} },
  "simpler POST": { for: "all", ask: ["?section=world&id=abcdef123456&lang=en"] },
  "status GET": { for: "all", ask: ["", "?schedule=1"] },
  "stock GET": { for: "all", ask: ["?symbol=SPY"] },
  "tell GET": { for: "all", ask: ["?section=world&id=today"] },
  "today GET": { for: "all" },
  "today/ics GET": { for: "all", ask: ["?date=2026-12-16&title=x&lang=en"] },
  "track GET": { for: "all", ask: ["", ...each(), "?format=csv", "?ticker=ZBRA"] },
  "track/image GET": { for: "all", ask: ["?section=world&view=pre"] },
  "translate POST": { for: "all", ask: [...each("&lang=vi"), ...each("&lang=vi&kind=predictions"), ...each("&lang=vi&variant=rules")] },
};
/** Auth.js's own route. */
const NOT_OURS = ["auth/[...nextauth]"];
/** With a password set, these answer without it: who asks (nothing about anybody), and the picture of the signs of a scam. */
const OPEN_ANYWAY = ["me GET", "safe/image GET"];

const API = path.join(__dirname, "../../src/app/api");
const routes = (at = ""): string[] =>
  readdirSync(path.join(API, at), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? routes(at ? `${at}/${e.name}` : e.name) : /^route\.tsx?$/.test(e.name) ? [at] : []));

const SECRET = /zebra|zbra|1234\.5/i;
const A = "zebra.reader@example.com";
const EMAIL: Record<Who, string | null> = { visitor: null, other: "bob@example.com", owner: "owner@example.com" };

(async () => {
  const U = await import("../../src/lib/users");
  const { withUser } = await import("../../src/lib/context");
  const store = await import("../../src/lib/store");
  const I = await import("../../src/lib/interests");
  const { saveHoldings } = await import("../../src/lib/portfolio");
  const { appendToChat } = await import("../../src/lib/chats");
  const { saveAlertSettings, DEFAULT_ALERTS } = await import("../../src/lib/alerts");
  const { syncMailSub } = await import("../../src/lib/morning-mail");
  const { storeBriefing, loadDigest } = await import("../../src/lib/briefings");
  const { settleBackground } = await import("../../src/lib/background");
  U.setSessionResolver(async (r) => (r.headers.get("x-who") ? { user: { email: r.headers.get("x-who"), name: "N" } } : null));

  type Handler = (r: Request, c?: unknown) => Promise<Response>;
  const mods = new Map<string, Record<string, Handler>>();
  const found: string[] = [];
  for (const r of routes()) {
    if (NOT_OURS.includes(r)) continue;
    const file = ["ts", "tsx"].map((x) => path.join(API, r, `route.${x}`)).find(existsSync)!;
    const m = (await import(file)) as Record<string, Handler>;
    mods.set(r, m);
    for (const k of ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]) if (typeof m[k] === "function") found.push(`${r} ${k}`);
  }
  assert.deepEqual(found.sort(), Object.keys(LIST).sort(), "every route and method says who it is for (add a line to LIST)");

  const call = async (what: string, q: string, headers: Record<string, string>) => {
    const [r, method] = what.split(" ");
    const body = LIST[what].body;
    const res = await mods.get(r)![method](new Request(`https://x.test/api/${r}${q}`, { method, headers, ...(method === "GET" ? {} : { body: JSON.stringify(body ?? {}) }) }));
    const text = await res.text();
    await settleBackground();
    return { status: res.status, text, cache: res.headers.get("cache-control") };
  };

  /* ================ accounts: one reader's things, and everybody else */
  const uid = U.uidFor(A);
  const interests = [{ id: "z", name: "Zebra words", query: "zebra stripes", tickers: ["ZBRA"] }];
  for (const e of [A, EMAIL.other!, EMAIL.owner!]) await U.touchUser({ uid: U.uidFor(e), email: e, admin: e === EMAIL.owner });
  const plant = async () => {
    await I.saveInterests(interests);
    await I.saveSettings({ briefingLanguage: "en", home: "jp", follows: [] } as never);
    await saveHoldings([{ symbol: "ZBRA", shares: 1234.5, cost: 10 }]);
    await saveAlertSettings({ ...DEFAULT_ALERTS, email: A, enabled: true, priceAlerts: [{ id: "p", symbol: "ZBRA", op: "above", value: 1, repeat: false, active: true, note: "zebra note", createdAt: "2026-12-16" }] });
    await syncMailSub();
    await appendToChat("chat-abc-1", "zebra question", { role: "assistant", content: "zebra answer" });
    const { hash } = await I.currentInterestSet();
    const d = { section: "interests", generatedAt: "2026-12-16T13:00:00.000Z", provider: "groq", language: "en", quotes: [], news: [{ id: "n1", title: "Zebra headline", link: "https://n/1", source: "S", publishedAt: "2026-12-16T12:00:00Z" }], analysis: { headline: "Zebra briefing", mood: "mixed", summary: ["zebra line"], events: [], watchNext: [], movers: [] } };
    await storeBriefing(`ib:${hash}`, d as never);
    await store.setJSON(`news:ib:${hash}`, { at: "2026-12-16T13:55:00.000Z", items: d.news });
    await store.setJSON(`calls:${hash}`, [{ id: "2026-12-15:ZBRA:d", date: "2026-12-15", ticker: "ZBRA", interest: "Zebra words", direction: "up", action: "HOLD", confidence: 60, provider: "groq", madeAt: "2026-12-15T13:00:00Z" }]);
    const run = { phase: "pre", at: "2026-12-16T13:00:00.000Z", provider: "groq", date: "2026-12-16", items: [{ interest: "Zebra words", ticker: "ZBRA", direction: "up", confidence: 60, horizon: "today", action: "HOLD", actionTrigger: "t", rationale: "zebra reason", risks: "r" }] };
    await store.setJSON(`pred:ib:${hash}:us`, { scope: `ib:${hash}:us`, section: "interests", market: "ius", tz: "America/New_York", daily: run });
    await store.setJSON(`pred:ib:${hash}:us:input:pre`, { at: run.at, provider: "groq", data: "POSITIONS (weights only):\nZBRA: 100% of portfolio" });
  };
  await withUser(uid, plant);
  /** The reader's own rows: `u:<uid>:*`, and what stands under them in the lists for everybody. */
  const mine = () => JSON.stringify([[...db].filter(([k]) => k.startsWith(`u:${uid}:`)).map(([k, v]) => [k, v.v]).sort(), JSON.parse(db.get("mail:subs")!.v)[uid], JSON.parse(db.get("users")!.v).find((u: { uid: string }) => u.uid === uid)]);
  const planted = mine();
  assert.ok(planted.includes("1234.5") && planted.includes("zebra answer") && planted.includes(A), "the reader's things are planted");

  // Without this the rest would prove nothing: the reader does get their own things, at every address that has them.
  const seen: string[] = [];
  for (const what of Object.keys(LIST)) {
    if (!what.endsWith(" GET") || LIST[what].for === "clock") continue;
    for (const q of LIST[what].ask ?? [""]) if (SECRET.test((await call(what, q, { "x-who": A })).text)) seen.push(what);
  }
  assert.deepEqual([...new Set(seen)].sort(), ["alerts GET", "calendar GET", "chats GET", "digest GET", "history GET", "interests GET", "me GET", "news GET", "portfolio GET", "predictions GET", "track GET"], "where a reader's own things come back to them");

  const before = mine(); // with what the reader's own visits counted
  for (const who of ["visitor", "other", "owner"] as Who[]) {
    const headers: Record<string, string> = EMAIL[who] ? { "x-who": EMAIL[who]! } : {};
    for (const what of Object.keys(LIST)) {
      const l = LIST[what];
      for (const q of l.ask ?? [""]) {
        const r = await call(what, q, headers);
        const at = `${what}${q} as ${who}`;
        assert.ok(!SECRET.test(r.text), `${at}: another reader's things came back: ${SECRET.exec(r.text)?.[0]}`);
        const refused = l.for === "all" ? false : l.for === "clock" ? true : l.for === "owner" ? who !== "owner" : who === "visitor";
        if (refused) assert.ok([401, 403].includes(r.status), `${at}: refused, not ${r.status}`);
        else assert.ok(![401].includes(r.status), `${at}: allowed, not ${r.status}`);
        // A reply about somebody must not stay in a browser or on the way: only what is the same for all says otherwise.
        if (!refused && l.for !== "all") assert.match(r.cache ?? "", /private|no-store/, `${at}: ${r.cache}`);
        if (/\bpublic\b/.test(r.cache ?? "")) assert.ok(l.for === "all" && !q.includes("section=interests"), `${at} is kept for everybody`);
      }
    }
    assert.equal(mine(), before, `nothing ${who} sent changed the reader's things`);
  }
  // Every private answer, also of the routes that anybody may ask.
  for (const what of ["me GET", "settings GET", "interests GET", "status GET", "track GET", "history GET"]) assert.match((await call(what, "", { "x-who": A })).cache ?? "", /private|no-store/, `${what} says who may keep it`);

  /* ================ one owner and a password */
  for (const k of ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"]) delete process.env[k];
  process.env.APP_PASSWORD = "pw";
  process.env.VIEWER_PASSWORD = "look";
  db.clear();
  await withUser("owner", async () => {
    await plant();
    // What the owner holds adds its price to the briefing: a guest gets the briefing without it.
    await I.saveInterests([{ id: "s", name: "Index", query: "stocks", tickers: ["SPY"] }]);
    const { hash } = await I.currentInterestSet();
    const quote = (symbol: string) => ({ symbol, price: 1, changePct: 1, history: [] });
    await storeBriefing(`ib:${hash}`, { ...(await loadDigest("world")), section: "interests", generatedAt: "2026-12-16T13:00:00.000Z", provider: "groq", language: "en", news: [], quotes: [quote("SPY"), quote("ZBRA")], technicals: { SPY: {}, ZBRA: {} }, analysis: { headline: "H", mood: "mixed", summary: ["a line"], events: [], watchNext: [], movers: [] } } as never);
    await store.setJSON(`pred:ib:${hash}:us:input:pre`, { at: "2026-12-16T13:00:00.000Z", provider: "groq", data: "POSITIONS (weights only):\nZBRA: 100% of portfolio" });
  });
  const own = () => JSON.stringify([...db].filter(([k]) => /^(interests|settings|portfolio|chats|alerts:settings|mail:subs)$/.test(k)).map(([k, v]) => [k, v.v]).sort());
  const had = own();
  for (const [who, pw] of [["nobody", ""], ["somebody guessing", "wrong"], ["a guest", "look"]] as const)
    for (const what of Object.keys(LIST)) {
      const l = LIST[what];
      for (const q of l.ask ?? [""]) {
        const r = await call(what, q, pw ? { "x-app-password": pw } : {});
        const at = `${what}${q} as ${who}, password mode`;
        assert.ok(!SECRET.test(r.text), `${at}: what the owner holds came back`);
        const guest = who === "a guest";
        if (!guest && !OPEN_ANYWAY.includes(what)) assert.ok([400, 401].includes(r.status), `${at}: ${r.status}`);
        if (guest && ["account", "owner"].includes(l.for)) assert.equal(r.status, 403, at);
        if (!guest && what === "me GET") assert.deepEqual(JSON.parse(r.text), { mode: "single", user: null, admin: false, refresh: null }, "nothing about the owner without the password");
      }
    }
  assert.equal(own(), had, "and nothing was changed");
  // The owner does get it: the guest's answers above are empty because of who asks.
  for (const [what, q] of [["predictions GET", "?section=interests&inputs=1"], ["digest GET", "?section=interests&lang=en"], ["portfolio GET", ""]]) assert.match((await call(what, q, { "x-app-password": "pw" })).text, SECRET, `${what} for the owner`);

  console.error = quiet;
  console.log("WHO-MAY OK");
})().catch((e) => {
  console.error = quiet;
  console.error(e);
  process.exit(1);
});
