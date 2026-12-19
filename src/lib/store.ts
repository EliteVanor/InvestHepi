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
const redis = url && token ? new Redis({ url, token }) : null;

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
 * The command meter: this instance's Redis commands since its last flush. `flushMeter` adds them to
 * today's total (`redis:cmds:<UTC date>`, one INCRBY), which the admin's Status panel shows.
 */
const meter = { pending: 0 };
const count = (n = 1) => void (redis && (meter.pending += n));
export const meterKey = (day: string) => `redis:cmds:${day}`;
/** Commands this instance made since the last flush (tests). */
export const meterPending = () => meter.pending;
export async function flushMeter(min = 1): Promise<void> {
  if (!redis || meter.pending < min) return;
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

export async function getJSON<T>(key: string): Promise<T | null> {
  const hit = memoGet(key);
  if (hit) return hit.v as T | null;
  let v: T | null;
  if (redis) {
    count();
    v = (await redis.get<T>(key)) ?? null;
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
  const out = new Map<string, T | null>();
  const want: string[] = [];
  for (const k of new Set(keys)) {
    const hit = memoGet(k);
    if (hit) out.set(k, hit.v as T | null);
    else want.push(k);
  }
  if (want.length) {
    if (redis) {
      count();
      const got = await redis.mget<(T | null)[]>(...want);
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
  if (redis) {
    count();
    await (ttlSec ? redis.set(key, value, { ex: ttlSec }) : redis.set(key, value));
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
  if (redis) {
    count(2);
    const [n] = await redis.pipeline().incr(key).expire(key, ttlSec).exec<[number, number]>(); // one request, atomic
    return n;
  }
  return noMemo(async () => {
    const n = ((await getJSON<number>(key)) ?? 0) + 1;
    await setJSON(key, n);
    return n;
  });
}

export async function delJSON(key: string): Promise<void> {
  memoPut(key, null);
  if (redis) {
    count();
    await redis.del(key);
    return;
  }
  await fs.rm(fileFor(key), { force: true });
}

/**
 * A lock that expires on its own: returns a token if taken, null if someone else holds it.
 * Atomic on Redis (SET NX EX). Files (local dev): create-exclusive, and an expired lock is taken over by
 * moving it aside (rename is atomic), so two callers can't both delete-and-recreate it.
 */
export async function takeLock(key: string, ttlSec: number): Promise<string | null> {
  const token = Math.random().toString(36).slice(2);
  if (redis) {
    count();
    return (await redis.set(key, token, { nx: true, ex: ttlSec })) === "OK" ? token : null;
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
  if (redis) {
    count();
    await redis.eval(RELEASE_SCRIPT, [key], [token]);
    return;
  }
  const taken = await moveAside(fileFor(key));
  if (!taken) return;
  if ((taken.value as { token?: string } | null)?.token === token) await fs.rm(taken.tmp, { force: true });
  else await restore(taken.tmp, fileFor(key)); // someone else's lock (ours expired): put it back
}
