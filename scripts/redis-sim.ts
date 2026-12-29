/**
 * Test helper (V_23): a fake Upstash REST server that counts every billed command, and a simulated day
 * of the whole app (scheduler ticks from the pokers and the chain, AI units with mocked replies, feeds,
 * prices, and one reader's open tab). It measures the Redis commands a day costs, so a change that adds
 * commands shows up as a number. Not a suite (no `test` in the name); `scripts/v19/redis-budget.ts` uses it.
 *
 * Billing follows Upstash's rules: each command counts once, MGET counts once whatever the number of
 * keys, each command inside a pipeline counts on its own.
 */
import { HOME_IDS } from "../src/lib/home-id";
import { isStoryCall, storyReply } from "./story-reply";

export const FAKE_URL = "https://fake.upstash.test";

/** The controllable clock: `Date.now()` and `new Date()` read `clock.ms`. */
export const clock = { ms: 0 };
export function installClock(at: string) {
  clock.ms = Date.parse(at);
  const Real = Date;
  class SimDate extends Real {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(clock.ms);
      else super(...(args as [number]));
    }
    static now() {
      return clock.ms;
    }
  }
  globalThis.Date = SimDate as unknown as DateConstructor;
}
/**
 * Hold the clock still from now on, for a test that counts up to a limit per minute: a run that crosses a full minute would start
 * counting again (it did, on Dec 25). Replacing only `Date.now` is not enough: `new Date()` does not read it. Returns what lets it run on.
 */
export function holdClock(): () => void {
  const Real = Date;
  installClock(new Date().toISOString());
  return () => void (globalThis.Date = Real);
}

export const db = new Map<string, { v: string; exp?: number }>();
export const counts = new Map<string, number>();
export let total = 0;
/** Group a key into its family: digits, hashes and dates folded, at most three parts. */
const family = (k: string) =>
  k.replace(/[0-9a-f]{8,}/g, "<h>").replace(/\d{4}-\d\d-\d\d(T[\d:.Z]*)?/g, "<d>").split(":").slice(0, 2).join(":");

function live(k: string) {
  const e = db.get(k);
  if (e?.exp && e.exp <= clock.ms) {
    db.delete(k);
    return undefined;
  }
  return e;
}

function run(cmd: unknown[]): unknown {
  const [c, ...a] = cmd.map(String);
  const C = c.toUpperCase();
  total++;
  const fam = C === "MGET" ? `MGET (${a.length} keys)` : C === "EVAL" || C === "EVALSHA" ? `${C} ${family(a[2] ?? "")}` : `${C} ${family(a[0] ?? "")}`;
  counts.set(fam, (counts.get(fam) ?? 0) + 1);
  if (C === "GET") return live(a[0])?.v ?? null;
  if (C === "MGET") return a.map((k) => live(k)?.v ?? null);
  if (C === "SET") {
    const up = a.map((x) => x.toUpperCase());
    if (up.includes("NX") && live(a[0])) return null;
    const ex = up.indexOf("EX");
    db.set(a[0], { v: a[1], exp: ex > 0 ? clock.ms + Number(a[ex + 1]) * 1000 : undefined });
    return "OK";
  }
  if (C === "SCAN") {
    // In parts of `count` keys, as the real one: whoever stops after the first part misses keys.
    const opt = (n: string) => a[a.findIndex((x) => x.toUpperCase() === n) + 1];
    const all = [...db.keys()];
    const from = Number(a[0]);
    const to = from + Number(opt("COUNT"));
    const glob = new RegExp(`^${opt("MATCH").replace(/\\?[.+^${}()|[\]\\]|\*/g, (x) => (x === "*" ? ".*" : `\\${x.at(-1)}`))}$`);
    return [to >= all.length ? "0" : String(to), all.slice(from, to).filter((k) => live(k) && glob.test(k))];
  }
  if (C === "DEL") return a.filter((k) => db.delete(k)).length;
  if (C === "INCR" || C === "INCRBY") {
    const n = Number(live(a[0])?.v ?? 0) + (C === "INCRBY" ? Number(a[1]) : 1);
    db.set(a[0], { v: String(n), exp: live(a[0])?.exp });
    return n;
  }
  if (C === "EXPIRE") {
    const e = live(a[0]);
    if (e) e.exp = clock.ms + Number(a[1]) * 1000;
    return e ? 1 : 0;
  }
  if (C === "EVAL" || C === "EVALSHA") {
    // releaseLock's script: delete the key only if it still holds our token.
    const k = a[2];
    if (live(k)?.v === a[3]) db.delete(k);
    return 1;
  }
  return 1;
}

const enc = (v: unknown, b64: boolean): unknown =>
  typeof v === "string" && b64 ? Buffer.from(v).toString("base64") : Array.isArray(v) ? v.map((x) => enc(x, b64)) : v;

export function upstashResponse(url: string, init?: RequestInit): Response {
  const b64 = new Headers(init?.headers).get("upstash-encoding") === "base64";
  const body = JSON.parse(String(init?.body));
  const multi = url.includes("/pipeline") || url.includes("/multi-exec");
  if (url.includes("/multi-exec")) total += 2; // MULTI and EXEC are billed too
  const out = multi ? (body as unknown[][]).map((c) => ({ result: enc(run(c), b64) })) : { result: enc(run(body), b64) };
  return new Response(JSON.stringify(out), { status: 200, headers: { "content-type": "application/json" } });
}

/** A snapshot of the counters, and the change since an earlier one. */
export const snap = () => ({ total, counts: new Map(counts) });
export function since(s: ReturnType<typeof snap>) {
  const diff = new Map<string, number>();
  for (const [k, n] of counts) if (n - (s.counts.get(k) ?? 0)) diff.set(k, n - (s.counts.get(k) ?? 0));
  return { total: total - s.total, counts: diff };
}
export const top = (m: Map<string, number>, n = 12) =>
  [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v} ${k}`).join(" | ");

/* ------------------------------------------------------- the rest of the world */

const analysisJson = JSON.stringify({
  headline: "AI headline", mood: "mixed", summary: ["s"], events: [], watch_next: [], movers: [], scenarios: [], outlook: [],
});
/** What each AI job was sent: calls, characters in all, and of them the rules that are the same every time. */
export const aiSent: Record<string, { calls: number; chars: number; rules: number }> = {};
/** What production sees: Yahoo refuses servers; and a bad day, when Eastmoney does not answer either. */
export const refuse = { yahoo: false, eastmoney: false };
let feedFetches = 0;
const WORDS = "bank rate oil gold chip court vote trade tariff bond yield storm drug merger strike election budget rally slump factory export import loan crypto housing jobs wage port mine steel airline retail energy solar wheat coffee rice copper nickel lithium shipping rail".split(" ");
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
};

/** Every outside request: the fake Upstash, AI replies, prices relative to the sim clock, feeds. */
export async function fakeFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(FAKE_URL)) return upstashResponse(url, init);
  if (url.includes("api.groq.com") || url.includes("generativelanguage")) {
    const body = JSON.parse(String(init?.body));
    const system: string = body.messages?.[0]?.content ?? "";
    const user: string = body.messages?.[1]?.content ?? "";
    let content = analysisJson;
    const job = system.startsWith("You translate") ? "translate" : isStoryCall(system) ? "stories" : system.includes("You are the forecaster") ? "predictions" : system.includes("concept") ? "concepts" : "other";
    const sent = (aiSent[job] ??= { calls: 0, chars: 0, rules: 0 });
    sent.calls++;
    sent.chars += system.length + user.length;
    sent.rules += system.length;
    if (system.startsWith("You translate")) {
      try {
        content = JSON.stringify((JSON.parse(user) as string[]).map((s) => `vi:${s}`));
      } catch {
        content = "[]";
      }
    } else if (isStoryCall(system)) content = storyReply(user);
    else if (system.includes("You are the forecaster")) {
      const marks = [...user.matchAll(/^- (.+?) \(benchmark (\S+?)[;)]/gm)];
      const hz = user.includes("BEFORE-MARKET") ? ["today", "this week"] : ["today"];
      content = JSON.stringify({ calls: marks.flatMap((m) => hz.map((h) => ({ interest: m[1], ticker: m[2], horizon: h, direction: "up", confidence: 60, action: "HOLD", action_trigger: "t", rationale: "r", risks: "k" }))) });
    } else if (system.includes("concept")) content = JSON.stringify({ concepts: [] });
    return new Response(JSON.stringify({ choices: [{ message: { content } }], usage: { total_tokens: 6000 } }), { status: 200 });
  }
  const now = clock.ms;
  const mins = (n: number, step: number) => Array.from({ length: n }, (_, i) => Math.floor(now / 1000) - (n - 1 - i) * step);
  const days = () => Array.from({ length: 30 }, (_, i) => Math.floor(now / 86400_000) * 86400 - (30 - i) * 86400 + 12 * 3600);
  if ((refuse.yahoo && url.includes("finance.yahoo")) || (refuse.eastmoney && url.includes("eastmoney.com"))) return new Response("", { status: 429 });
  if (url.includes("/v8/finance/spark")) {
    const syms = decodeURIComponent(url.split("symbols=")[1].split("&")[0]).split(",");
    const ts = url.includes("range=1d") ? mins(24, 300) : days();
    return new Response(JSON.stringify(Object.fromEntries(syms.map((sym) => [sym, { timestamp: ts, close: ts.map((_, i) => 100 + i * 0.1), chartPreviousClose: 99 }]))), { status: 200 });
  }
  if (url.includes("vndirect.com.vn") && url.includes("q=code:")) {
    const codes = decodeURIComponent(url.split("q=code:")[1].split("~")[0]).split(",");
    const rows = codes.flatMap((code) => days().map((ts, i) => ({ code, date: new Date(ts * 1000).toISOString().slice(0, 10), close: 50 + i * 0.1, adClose: 50 + i * 0.1, nmVolume: 9, accumulatedVol: 9 })));
    return new Response(JSON.stringify({ data: rows }), { status: 200 });
  }
  if (url.includes("entrade.com.vn")) {
    const t = mins(120, 60);
    return new Response(JSON.stringify({ t, o: t.map(() => 50), h: t.map(() => 51), l: t.map(() => 49), c: t.map((_, i) => 50 + i * 0.01), v: t.map(() => 9) }), { status: 200 });
  }
  if (url.includes("eastmoney.com")) {
    const bj = (sec: number) => new Date(sec * 1000 + 8 * 3600_000).toISOString().slice(0, 16).replace("T", " ");
    return new Response(JSON.stringify({ data: { preClose: 100, trends: mins(120, 60).map((sec, i) => `${bj(sec)},${100 + i * 0.01}`) } }), { status: 200 });
  }
  if (/rss|news\.google|feeds|\.xml|\/feed/.test(url)) {
    // Realistic volume: 15 distinct headlines per feed, stable for 2 hours, so a section holds ~100 stories like production.
    feedFetches++;
    const bucket = Math.floor(now / 7200_000);
    const items = Array.from({ length: 15 }, (_, i) => {
      const h = hash(`${url}|${bucket}|${i}`);
      const title = Array.from({ length: 6 }, (_, j) => WORDS[(h >>> (j * 4)) % WORDS.length] + WORDS[(h * (j + 7)) % WORDS.length].slice(0, 3)).join(" ");
      return `<item><title>${title}</title><link>https://n/${h}</link><pubDate>${new Date(now - i * 600_000).toUTCString()}</pubDate></item>`;
    }).join("");
    return new Response(`<?xml version="1.0"?><rss><channel>${items}</channel></rss>`, { status: 200 });
  }
  return new Response("", { status: 404 });
}

/** Env for a simulated production instance (single-user mode, Redis = the fake). */
export function simEnv() {
  process.env.KV_REST_API_URL = FAKE_URL;
  process.env.KV_REST_API_TOKEN = "t";
  process.env.VERCEL = "1";
  process.env.CRON_SECRET = "cron";
  process.env.GROQ_API_KEY = "g";
  process.env.GEMINI_API_KEY = "m";
  for (const k of ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "APP_URL", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL", "ANTHROPIC_API_KEY", "LLM_PROVIDER", "FINNHUB_API_KEY", "APP_PASSWORD", "VIEWER_PASSWORD"]) delete process.env[k];
  globalThis.fetch = fakeFetch as typeof fetch;
}

export interface DayResult {
  total: number;
  background: number;
  reader: number;
  /** All eleven home markets, open around the clock. */
  home: number;
  ticks: number;
  units: number;
  byFamily: Map<string, number>;
  readerByRoute: Map<string, number>;
}

/**
 * One simulated day from `start` (ISO, 24 h): pokes every 15 min (Vercel) and 30 min (cron-job.org),
 * a chained tick 70 s after each tick that ran a unit, and one reader tab open from 07:00 to 19:00
 * (World visible: headlines and predictions every 5 min, the briefing every 10, My Interests' headlines
 * every 30; a fresh page load of every section each hour).
 */
export async function simulateDay(start: string): Promise<DayResult> {
  const { runTick } = await import("../src/lib/scheduler");
  const route = async (p: string) => (await import(`../src/app/api/${p.split("?")[0]}/route`)) as { GET: (r: Request) => Promise<Response> };
  const get = async (p: string) => {
    const r = await (await route(p)).GET(new Request(`http://sim.test/api/${p}`));
    await r.text();
  };
  const t0 = Date.parse(start);
  const begin = snap();
  let ticks = 0;
  let units = 0;
  let reader = 0;
  let home = 0;
  const readerByRoute = new Map<string, number>();
  const readerGet = async (p: string) => {
    const s = total;
    await get(p).catch(() => {});
    reader += total - s;
    const k = p.split("&")[0];
    readerByRoute.set(k, (readerByRoute.get(k) ?? 0) + total - s);
  };
  const tick = async () => {
    ticks++;
    const r = await runTick({ sleep: async (ms) => void (clock.ms += ms) }).catch(() => ({}) as { unit?: unknown });
    if ("unit" in r && r.unit) units++;
    return !!("unit" in r && r.unit);
  };
  for (let m = 0; m < 24 * 60; m++) {
    clock.ms = Math.max(clock.ms, t0 + m * 60_000);
    const hour = Math.floor(m / 60) + Number(start.slice(11, 13));
    const local = hour % 24;
    if (local >= 7 && local < 19) {
      if (m % 60 === 0) for (const s of ["world", "us", "vn", "interests"]) for (const p of [`news?section=${s}`, `predictions?section=${s}`, `digest?section=${s}&lang=en`]) await readerGet(p);
      if (m % 60 === 0) for (const p of ["me", "status"]) await readerGet(p);
      if (m % 5 === 0) for (const p of ["news?section=world", "predictions?section=world"]) await readerGet(p);
      if (m % 10 === 0) await readerGet("digest?section=world&lang=en");
      if (m % 30 === 0) await readerGet("news?section=interests");
    }
    // V_38: somebody somewhere has World open for every home market, all day (the block asks every 5 minutes).
    if (m % 5 === 0) {
      const s = total;
      refuse.yahoo = true;
      for (const id of HOME_IDS) await get(`home?market=${id}`).catch(() => {});
      refuse.yahoo = false;
      home += total - s;
    }
    if (m % 15 === 0 || m % 30 === 0) {
      // The pokers; a tick that ran a unit chains another one (70 s later on the sim clock).
      let chained = await tick();
      for (let guard = 0; chained && guard < 30; guard++) {
        clock.ms += 70_000;
        chained = await tick();
      }
    }
  }
  const d = since(begin);
  return { total: d.total, background: d.total - reader - home, reader, home, ticks, units, byFamily: d.counts, readerByRoute };
}
