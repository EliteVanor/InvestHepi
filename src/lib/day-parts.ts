/**
 * V_35: reading for the "Today in ..." cards (vn-day.ts, us-day.ts): each part of a snapshot is its own read with its
 * own last good value in this instance, and a snapshot is one promise shared by all readers.
 */
import { USER_AGENT } from "./user-agent";
const RETRY_MS = 60_000;
const STAND_IN_MS = 24 * 3600_000;

export async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...headers }, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}`);
  return res.json();
}

/** What `read` gives, or null when it fails or needs longer than `maxMs`: an email or a page does not wait for slow sources. */
export async function inTime<R>(read: Promise<R>, maxMs: number): Promise<R | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((r) => (timer = setTimeout(() => r(null), maxMs)));
  const got = await Promise.race([read.catch(() => null), late]);
  clearTimeout(timer);
  return got;
}

export function dayReader<S extends { missing: unknown[] }>(freshMs: (now: Date) => number, read: (now: Date, part: PartReader) => Promise<S>) {
  const kept = new Map<string, { at: number; value: unknown }>();
  let last: { at: number; until: number; value: Promise<S> } | null = null;

  /** `get`'s value, kept; a failed or empty read stands on the last good one for a day (its own date is shown). */
  const partAt = (now: Date): PartReader => async (key, get) => {
    const had = kept.get(key) as { at: number; value: Awaited<ReturnType<typeof get>> } | undefined;
    if (had && now.getTime() - had.at < freshMs(now)) return had.value;
    const got = await get().catch(() => null);
    if (got != null) {
      if (kept.size > 50) kept.delete(kept.keys().next().value!);
      kept.set(key, { at: now.getTime(), value: got });
    } else if (had && now.getTime() - had.at < STAND_IN_MS) return had.value;
    return got;
  };

  return {
    /** The snapshot. Never throws: a dead source is named in `missing`, and tried again after a minute. */
    get(now = new Date()): Promise<S> {
      if (last && now.getTime() < last.until && now.getTime() >= last.at) return last.value;
      const mine = { at: now.getTime(), until: now.getTime() + freshMs(now), value: read(now, partAt(now)) };
      last = mine;
      mine.value.then((v) => v.missing.length && (mine.until = now.getTime() + RETRY_MS), () => (last = null));
      return mine.value;
    },
    /** Tests only. */
    clear() {
      kept.clear();
      last = null;
    },
  };
}

export type PartReader = <T>(key: string, get: () => Promise<T | null>) => Promise<T | null>;

/**
 * One read per key for everybody in this instance (V_39, company pages): kept `ms`, a failed one tried again after a minute with
 * the last good value standing in for a day. `max` keys at most, the oldest go first.
 */
export function keeper(max: number) {
  const kept = new Map<string, { until: number; value: Promise<unknown>; good: { at: number; v: unknown } | null }>();
  return {
    get<T>(key: string, now: number, ms: number, read: () => Promise<T>): Promise<T | null> {
      const had = kept.get(key);
      if (had && had.until > now) return had.value as Promise<T | null>;
      const slot: { until: number; value: Promise<unknown>; good: { at: number; v: unknown } | null } = { until: now + ms, good: had?.good ?? null, value: Promise.resolve(null) };
      slot.value = read().then(
        (v) => ((slot.good = { at: now, v }), v),
        () => ((slot.until = now + RETRY_MS), slot.good && now - slot.good.at < ms + STAND_IN_MS ? slot.good.v : null),
      );
      kept.delete(key);
      kept.set(key, slot);
      while (kept.size > max) kept.delete(kept.keys().next().value!);
      return slot.value as Promise<T | null>;
    },
    clear: () => kept.clear(),
  };
}
