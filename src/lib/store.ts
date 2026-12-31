/**
 * Tiny key-value store.
 * - Upstash Redis when configured (Vercel's Upstash integration sets KV_REST_API_URL / KV_REST_API_TOKEN).
 * - Local JSON files in .data/ otherwise (fine for `npm run dev`; NOT persistent on Vercel).
 */
import { Redis } from "@upstash/redis";
import { AsyncLocalStorage } from "node:async_hooks";
import { promises as fs } from "fs";
import path from "path";

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
// One retry, not the client's default five (~4.3 s of back-off per command): when Upstash can't be
// reached, the store guard below takes over instead of a request running into the function's time limit.
const redis = url && token ? new Redis({ url, token, retry: { retries: 1, backoff: () => 100 } }) : null;

export const storeKind = redis ? "redis" : process.env.VERCEL ? "ephemeral" : "file";

// STORE_DIR lets each test process use its own directory (the test runners set it), so parallel runs never share state.
const dir = process.env.STORE_DIR || (process.env.VERCEL ? "/tmp/invest-helper" : path.join(process.cwd(), ".data"));
const fileFor = (key: string) => path.join(dir, key.replace(/[^a-z0-9_-]/gi, "_") + ".json");

/*
 * Redis commands are the free plan's tightest limit (500K a month, ~16K a day; V_23 targets 12K). Two
 * tools keep the count down:
 * - a memo (`withMemo`): inside one tick or one request, a key is read once (for up to MEMO_MS) and
 *   writes update the memo, so code that reads the same key from several places costs one GET;
 * - `getMany`: several keys in one MGET, which Upstash bills as one command.
 * Locks and counters never go through the memo. `noMemo` reads past it (polling for another instance's write).
 */
type Memo = Map<string, { v: unknown; at: number }>;
const memoAls = new AsyncLocalStorage<Memo | null>();
const MEMO_MS = 15_000;
const clone = <T>(v: T): T => (v == null || typeof v !== "object" ? v : structuredClone(v));

/** Run `fn` with a memo (nested calls share the outer one). */
export function withMemo<T>(fn: () => Promise<T>): Promise<T> {
  return memoAls.getStore() ? fn() : memoAls.run(new Map(), fn);
}
/** Run `fn` with no memo: every read goes to the store (a poll waiting for another instance's write). */
export function noMemo<T>(fn: () => Promise<T>): Promise<T> {
  return memoAls.run(null, fn);
}
function memoGet(key: string): { v: unknown } | null {
  const m = memoAls.getStore();
  const hit = m?.get(key);
  return hit && Date.now() - hit.at < MEMO_MS ? { v: clone(hit.v) } : null;
}
/** `written`: a value this instance just stored is kept as Redis will hand it back (JSON), so a read after a write matches a fresh read. */
function memoPut(key: string, v: unknown, written = false) {
  const m = memoAls.getStore();
  if (!m) return;
  m.set(key, { v: written ? (v === undefined ? null : JSON.parse(JSON.stringify(v))) : clone(v), at: Date.now() });
}

/*
 * When Redis refuses (Upstash's monthly free limit used up, an outage, a network error), the site must
 * keep serving instead of answering 500 everywhere (Dec 16-20 2026). Every Redis call goes through
 * `viaRedis`: on an error the store is marked down for DOWN_MS and the call falls back to this
 * instance's memory, which holds the last values this instance read or wrote (MEM_MAX keys, oldest out).
 * Readers then get what this instance last saw, or nothing; writes stay in memory and are lost with the
 * instance. While down, `storeDown()` tells the scheduler and the AI routes to spend nothing (no usage
 * counters, no locks shared between instances), and the digest route serves the rule-based copy built
 * from live headlines. The first call after DOWN_MS tries Redis again.
 *
 * Reads and writes are marked down apart (V_33): on Dec 21 2026 Upstash answered reads again while something
 * else was still refused, and each refusal hid every stored value for a minute, so readers flipped between
 * two versions of the page. Reads stop only when a read is refused. A value that reached only this instance's
 * memory (`unsaved`) is read from there until a write gets through.
 */
const DOWN_MS = 60_000;
/** While down, a write tries Redis again only this long after the last failure (a request writing several keys waits once). */
const WRITE_RETRY_MS = 5_000;
const MEM_MAX = 500;
/** A value read while Redis answered is kept this long (Redis may expire it sooner; locks are never read this way). */
const READ_KEEP_MS = 6 * 3600_000;
const mark = () => ({ until: 0, since: 0, error: "", lastFail: 0 });
const down = { read: mark(), write: mark() };
type Way = keyof typeof down;
const unsaved = new Set<string>();
/**
 * V_48: a refused read looks like "nothing there". Whoever adds one entry to such a list and saves it would replace everything that Redis
 * holds, and that write gets through as soon as Redis is back, while reads still rest (`force` below). So a key of this kind that was read
 * blind (refused, and no copy in memory) is not written: the save counts as lost and the reader is asked to try again.
 */
const GROWS = /^(u:[^:]+:)?(users|settings|interests|portfolio|chats|calls(:.+)?|alerts:(settings|log|pending|ledger)|mail:(subs|sent)|reports:.+|corrections|threads:.+|said:.+|.+:history|concepts:all)$/;
/** What a reader fills in or saves (V_51). */
const OWN = /^(u:[^:]+:)?(settings|interests|portfolio|chats|alerts:settings)$/;
const blind = new Set<string>();
const readBlind = (key: string) => {
  if (!GROWS.test(key) || memGet(key) !== null) return;
  blind.add(key);
  if (OWN.test(key)) memoAls.getStore()?.set(UNREAD, { v: true, at: Infinity });
};
const mem = new Map<string, { v: unknown; exp: number }>();
/** What readers need first in an outage: the live headline lists and the rule-based copy are evicted last. */
const pinned = (key: string) => key.startsWith("news:") || key.endsWith(":rules");
/**
 * `copy`: a value this instance writes is copied as Redis would hand it back; a value read from Redis is
 * kept as is (no copy on the healthy path) and `memGet` hands out clones.
 */
function memSet(key: string, v: unknown, keepMs: number, copy: boolean) {
  mem.delete(key);
  mem.set(key, { v: copy ? (v === undefined ? null : JSON.parse(JSON.stringify(v ?? null))) : v, exp: Date.now() + keepMs });
  if (mem.size <= MEM_MAX) return;
  for (const k of mem.keys()) {
    if (mem.size <= MEM_MAX) break;
    if (!pinned(k)) mem.delete(k);
  }
  while (mem.size > MEM_MAX) mem.delete(mem.keys().next().value as string);
}
const keepRead = (key: string, v: unknown) => memSet(key, v, READ_KEEP_MS, false);
const keepWrite = (key: string, v: unknown, ttlSec?: number) => memSet(key, v, ttlSec ? ttlSec * 1000 : Infinity, true);
/**
 * Whether an error means Redis is unavailable (network, the plan's limit, a 5xx) rather than a bad command:
 * only those trip the guard; a command error (a value over the size limit, a wrong type) is thrown as before.
 */
export function unavailable(e: unknown): boolean {
  const err = e as { name?: string; message?: string } | null;
  if (err?.name !== "UpstashError") return true; // fetch failures, timeouts, an unparsable answer
  return /limit|exceeded|quota|unavailable|timeout|overload|\b5\d\d\b/i.test(err.message ?? "");
}
function memGet<T>(key: string): T | null {
  const hit = mem.get(key);
  if (!hit) return null;
  if (hit.exp <= Date.now()) {
    mem.delete(key);
    return null;
  }
  return clone(hit.v) as T;
}
/** Run a Redis call; when Redis is (or just went) down for reads or for writes, run `fallback` on this instance's memory instead. */
async function viaRedis<T>(way: Way, op: () => Promise<T>, fallback: () => T | Promise<T>, force = false): Promise<T> {
  const m = down[way];
  // Writes try anyway (`force`): one blip must not turn the next minute's saves into memory-only copies;
  // but at most every WRITE_RETRY_MS, so a request writing several keys doesn't wait on each.
  if (Date.now() < m.until && !(force && Date.now() - m.lastFail >= WRITE_RETRY_MS)) return fallback();
  try {
    const out = await op();
    // A write that gets through also proves reads (a plan that refuses reads refuses writes); not the other way round.
    for (const w of way === "write" ? (["write", "read"] as const) : (["read"] as const)) {
      if (down[w].since) console.warn(`store: Redis answers ${w}s again after ${Math.round((Date.now() - down[w].since) / 1000)} s`);
      down[w] = mark();
    }
    if (way === "write") unsaved.clear();
    return out;
  } catch (e) {
    if (!unavailable(e)) throw e;
    const msg = ((e as Error)?.message ?? String(e)).slice(0, 200);
    if (!m.since) console.error(`store: Redis refused a ${way}, using memory for now: ${msg}`);
    // What refuses a read refuses a write too (an outage, a plan that is switched off); a refused write says nothing about reads.
    const now = Date.now();
    for (const w of way === "read" ? (["read", "write"] as const) : (["write"] as const)) down[w] = { since: down[w].since || now, error: msg, lastFail: now, until: now + DOWN_MS };
    return fallback();
  }
}
/** This instance's copy of a key whose last write Redis refused, or undefined (then Redis holds the truth). */
function unsavedCopy<T>(key: string): T | undefined {
  if (!unsaved.has(key)) return undefined;
  const v = memGet<T>(key);
  if (v === null) unsaved.delete(key);
  return v ?? undefined;
}
/** Redis is configured but refusing reads or writes: since when and why. Null when it answers (or isn't used). */
export function storeDown(): { since: string; error: string } | null {
  const now = Date.now();
  const refused = [down.read, down.write].filter((m) => m.since && now < m.until);
  if (!redis || !refused.length) return null;
  const first = refused.reduce((a, b) => (b.since < a.since ? b : a));
  return { since: new Date(first.since).toISOString(), error: first.error };
}
/** Reads are being refused: what came back empty may only be unreadable. Say that to a reader, never "nothing yet" (V_51). */
export const readsRefused = () => !!redis && !!down.read.since && Date.now() < down.read.until;
/*
 * A write that only reached memory is "lost" for this request (memo-scoped): `gate` turns a write
 * request (PUT, POST, DELETE) with one into a 503, so a reader is told their change didn't save.
 */
const LOST = "\u0000lost";
function markLost() {
  memoAls.getStore()?.set(LOST, { v: true, at: Infinity });
}
/** Whether a write in this request (inside `withMemo`) failed to reach Redis. */
export const lostWrites = () => !!memoAls.getStore()?.has(LOST);

/**
 * V_51: a reader's own list or choice was read blind in this request. A form filled with that "nothing" and saved a minute later, when Redis is
 * back, would replace what the reader really has, and no check here could tell. So `gate({ own: true })` answers "can't be read" instead.
 */
const UNREAD = "\u0000unread";
export const ownUnread = () => !!memoAls.getStore()?.has(UNREAD);

/** Tests: forget the down mark and the memory copy. */
export function resetStoreGuard() {
  down.read = mark();
  down.write = mark();
  unsaved.clear();
  blind.clear();
  mem.clear();
}

/*
 * The command meter: this instance's Redis commands since its last flush. `flushMeter` adds them to
 * today's total (`redis:cmds:<UTC date>`, one INCRBY), which the admin's Status panel shows.
 */
const meter = { pending: 0 };
const count = (n = 1) => void (redis && (meter.pending += n));
export const meterKey = (day: string) => `redis:cmds:${day}`;
export async function flushMeter(min = 1): Promise<void> {
  if (!redis || meter.pending < min || Date.now() < down.write.until) return;
  const n = meter.pending + 1; // + this INCRBY
  meter.pending = 0;
  const key = meterKey(new Date().toISOString().slice(0, 10));
  try {
    const total = await redis.incrby(key, n);
    if (total === n) {
      count();
      await redis.expire(key, 3 * 86400); // first flush of the day
    }
  } catch {
    meter.pending += n - 1; // try again next time
  }
}

/** The daily target the Status panel measures against (V_23: 12K, a quarter under the free 500K a month). */
export const redisDailyTarget = () => {
  const raw = Number(process.env.REDIS_DAILY_TARGET?.trim());
  return Number.isFinite(raw) && raw > 0 ? raw : 12_000;
};

/** Today's counted commands (UTC day, every instance's flushed meter), the pace for the whole day, and the target. Null without Redis. */
export async function redisToday(now = new Date()): Promise<{ today: number; projected: number; target: number } | null> {
  if (!redis) return null;
  const today = Number(await getJSON<number>(meterKey(now.toISOString().slice(0, 10))).catch(() => 0)) || 0;
  const dayStart = Date.parse(now.toISOString().slice(0, 10) + "T00:00:00Z");
  const elapsed = Math.max(1 / 24, (now.getTime() - dayStart) / 86_400_000); // at least an hour, so 00:05 doesn't project wildly
  return { today, projected: Math.round(today / elapsed), target: redisDailyTarget() };
}

/*
 * V_50: work that must leave no trace in the store, whatever happens to Redis meanwhile (a briefing written while it refuses,
 * lib/spare.ts). Inside, reads find only what this work wrote, writes stay in it and are gone with it, and locks always succeed. Only the
 * models' use counts (`llm:usage:*`) are shared with this instance's memory, so a model that refused stays left alone.
 */
interface Aside {
  own: Map<string, unknown>;
  /** Requests to a model this work may still make. */
  mayAsk: () => boolean;
}
const asideAls = new AsyncLocalStorage<Aside>();
export const asideOf = () => asideAls.getStore() ?? null;
export function leaveNoTrace<T>(mayAsk: () => boolean, fn: () => Promise<T>): Promise<T> {
  return memoAls.run(null, () => asideAls.run({ own: new Map(), mayAsk }, fn));
}
const usageKey = (key: string) => key.startsWith("llm:usage:");
const asideGet = <T,>(a: Aside, key: string): T | null => clone((a.own.get(key) ?? (usageKey(key) ? memGet<T>(key) : null)) as T | null);
function asideSet(a: Aside, key: string, v: unknown) {
  a.own.set(key, clone(v ?? null));
  if (usageKey(key)) keepWrite(key, v);
}

export async function getJSON<T>(key: string): Promise<T | null> {
  const aside = asideOf();
  if (aside) return asideGet<T>(aside, key);
  const hit = memoGet(key);
  if (hit) return hit.v as T | null;
  let v: T | null;
  if (redis) {
    const r = redis;
    const mine = unsavedCopy<T>(key);
    v = mine !== undefined ? mine : await viaRedis(
      "read",
      async () => {
        count();
        const got = (await r.get<T>(key)) ?? null;
        keepRead(key, got);
        blind.delete(key);
        return got;
      },
      () => {
        readBlind(key);
        return memGet<T>(key);
      },
    );
  } else {
    try {
      v = JSON.parse(await fs.readFile(fileFor(key), "utf8")) as T;
    } catch {
      v = null;
    }
  }
  memoPut(key, v);
  return v;
}

/** Several keys at once: one MGET (one billed command) for the ones the memo doesn't hold. Order kept; missing keys are null. */
export async function getMany<T>(keys: string[]): Promise<(T | null)[]> {
  const aside = asideOf();
  if (aside) return keys.map((k) => asideGet<T>(aside, k));
  const out = new Map<string, T | null>();
  const want: string[] = [];
  for (const k of new Set(keys)) {
    const hit = memoGet(k);
    const mine = hit ? undefined : unsavedCopy<T>(k);
    if (hit) out.set(k, hit.v as T | null);
    else if (mine !== undefined) out.set(k, mine);
    else want.push(k);
  }
  if (want.length) {
    if (redis) {
      const r = redis;
      const got = await viaRedis(
        "read",
        async () => {
          count();
          const res = await r.mget<(T | null)[]>(...want);
          want.forEach((k, i) => {
            keepRead(k, res[i] ?? null);
            blind.delete(k);
          });
          return res;
        },
        () => {
          want.forEach(readBlind);
          return want.map((k) => memGet<T>(k));
        },
      );
      want.forEach((k, i) => {
        out.set(k, got[i] ?? null);
        memoPut(k, got[i] ?? null);
      });
    } else {
      const got = await Promise.all(want.map((k) => noMemo(() => getJSON<T>(k))));
      want.forEach((k, i) => {
        out.set(k, got[i]);
        memoPut(k, got[i]);
      });
    }
  }
  return keys.map((k) => clone(out.get(k) ?? null));
}

/** Load keys into the memo in one MGET, so the reads that follow cost nothing. Outside a memo it does nothing. */
export async function prefetch(keys: string[]): Promise<void> {
  if (!memoAls.getStore() || !keys.length) return;
  await getMany(keys).catch(() => {});
}

/** `ttlSec` lets Redis expire the key (local files keep it; they're for development only). */
export async function setJSON<T>(key: string, value: T, ttlSec?: number): Promise<void> {
  const aside = asideOf();
  if (aside) return asideSet(aside, key, value);
  if (redis) {
    const r = redis;
    if (blind.has(key)) {
      // Lost, but Redis is asked again now (`force`): when it answers, the reader's next try works.
      await viaRedis(
        "read",
        async () => {
          count();
          keepRead(key, (await r.get(key)) ?? null);
          blind.delete(key);
        },
        () => {},
        true,
      );
      markLost();
      return;
    }
    keepWrite(key, value, ttlSec);
    await viaRedis(
      "write",
      async () => {
        count();
        await (ttlSec ? r.set(key, value, { ex: ttlSec }) : r.set(key, value));
      },
      () => {
        unsaved.add(key);
        markLost();
      },
      true,
    );
    memoPut(key, value, true);
    return;
  }
  await fs.mkdir(dir, { recursive: true });
  // Write aside, then rename into place (atomic): writeFile empties the file first, so a reader in between got null.
  const file = fileFor(key);
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2));
  await fs.rename(tmp, file);
  memoPut(key, value, true);
}

/**
 * Counter that expires on its own: the new count. One pipelined request (INCR + EXPIRE). Files (local dev) read and write, which is fine for one process.
 */
export async function incrWindow(key: string, ttlSec: number): Promise<number> {
  const n = await count1(key, ttlSec);
  if (!asideOf()) memoPut(key, n); // what this request reads of it afterwards is the new count
  return n;
}
async function count1(key: string, ttlSec: number): Promise<number> {
  const aside = asideOf();
  if (aside) {
    const n = (asideGet<number>(aside, key) ?? 0) + 1;
    asideSet(aside, key, n);
    return n;
  }
  if (redis) {
    const r = redis;
    return viaRedis(
      "write",
      async () => {
        count(2);
        const [n] = await r.pipeline().incr(key).expire(key, ttlSec).exec<[number, number]>(); // one request, atomic
        return n;
      },
      () => {
        const n = (memGet<number>(key) ?? 0) + 1; // this instance's count only: limits hold per instance while Redis is down
        keepWrite(key, n, ttlSec);
        unsaved.add(key);
        return n;
      },
    );
  }
  return noMemo(async () => {
    const n = ((await getJSON<number>(key)) ?? 0) + 1;
    await setJSON(key, n);
    return n;
  });
}

export async function delJSON(key: string): Promise<void> {
  const aside = asideOf();
  if (aside) return void aside.own.delete(key);
  memoPut(key, null);
  if (redis) {
    const r = redis;
    mem.delete(key);
    await viaRedis(
      "write",
      async () => {
        count();
        await r.del(key);
      },
      markLost,
      true,
    );
    return;
  }
  await fs.rm(fileFor(key), { force: true });
}

/**
 * Every key that starts with `prefix` or holds `part`, asked of the store itself (V_62, for deleting a reader): a list of names in the code
 * would miss the next key somebody adds. It walks all keys (one command per 1,000), so no page and no tick calls it. Throws when the store
 * does not answer: "nothing found" must mean that. Local files know a key by its file name.
 */
export async function keysWith(o: { prefix?: string; part?: string }): Promise<string[]> {
  const glob = (x: string) => x.replace(/[\\*?[\]^]/g, "\\$&");
  if (redis) {
    const out = new Set<string>();
    let cursor = "0";
    do {
      count();
      const [next, keys] = await redis.scan(cursor, { match: o.prefix ? `${glob(o.prefix)}*` : `*${glob(o.part!)}*`, count: 1000 });
      keys.forEach((k) => out.add(k));
      cursor = String(next);
    } while (cursor !== "0");
    return [...out].sort();
  }
  const plain = (x: string) => path.basename(fileFor(x), ".json");
  const names = (await fs.readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  return names.filter((f) => (o.prefix ? f.startsWith(plain(o.prefix)) : f.includes(plain(o.part!)))).sort();
}

/**
 * A lock that expires on its own: returns a token if taken, null if someone else holds it.
 * Atomic on Redis (SET NX EX). Files (local dev): create-exclusive, and an expired lock is taken over by
 * moving it aside (rename is atomic), so two callers can't both delete-and-recreate it.
 */
export async function takeLock(key: string, ttlSec: number): Promise<string | null> {
  if (asideOf()) return "aside";
  const token = Math.random().toString(36).slice(2);
  if (redis) {
    const r = redis;
    return viaRedis(
      "write",
      async () => {
        count();
        return (await r.set(key, token, { nx: true, ex: ttlSec })) === "OK" ? token : null;
      },
      () => {
        // This instance only: callers that spend anything check storeDown() first.
        if (memGet(key) != null) return null;
        keepWrite(key, token, ttlSec);
        return token;
      },
    );
  }
  await fs.mkdir(dir, { recursive: true });
  const file = fileFor(key);
  for (let tries = 0; tries < 3; tries++) {
    try {
      await fs.writeFile(file, JSON.stringify({ token, until: Date.now() + ttlSec * 1000 }), { flag: "wx" });
      return token;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
    const taken = await moveAside(file);
    if (!taken) continue; // it vanished: try to create it
    const held = taken.value as { until?: number } | null;
    if (held && (held.until ?? 0) > Date.now()) {
      await restore(taken.tmp, file); // still valid: put it back
      return null;
    }
    await fs.rm(taken.tmp, { force: true }); // expired: gone, try again
  }
  return null;
}

async function moveAside(file: string): Promise<{ tmp: string; value: unknown } | null> {
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    await fs.rename(file, tmp);
  } catch {
    return null;
  }
  let value: unknown = null;
  try {
    value = JSON.parse(await fs.readFile(tmp, "utf8"));
  } catch {}
  return { tmp, value };
}

async function restore(tmp: string, file: string): Promise<void> {
  try {
    await fs.link(tmp, file); // fails if someone created a new lock meanwhile: theirs stays
  } catch {}
  await fs.rm(tmp, { force: true });
}

const RELEASE_SCRIPT = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;

/** Delete the lock only if `token` still holds it: one step on Upstash (a server-side script), an atomic move on files. */
export async function releaseLock(key: string, token: string): Promise<void> {
  if (asideOf()) return;
  if (redis) {
    const r = redis;
    if (memGet(key) === token) mem.delete(key);
    await viaRedis(
      "write",
      async () => {
        count();
        await r.eval(RELEASE_SCRIPT, [key], [token]);
      },
      () => {},
    );
    return;
  }
  const taken = await moveAside(fileFor(key));
  if (!taken) return;
  if ((taken.value as { token?: string } | null)?.token === token) await fs.rm(taken.tmp, { force: true });
  else await restore(taken.tmp, fileFor(key)); // someone else's lock (ours expired): put it back
}
