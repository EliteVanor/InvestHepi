/**
 * V_50: a small shelf outside the database, for hours, not for good: Next's data cache (`unstable_cache`), which on Vercel is shared by the
 * instances of one region. It may forget anything at any time, so nothing that must survive goes here.
 *
 * `unstable_cache` runs its function when nothing is kept, and whoever asked waits for it. Here a reader never waits: the function only hands
 * over a value that `putOutside` brought, and throws without one (an error is never cached). The first value under a key stays: a second
 * `putOutside` gets the first one back. A value past its time is still handed out, so whoever reads checks its age.
 * Proven on Dec 25 2026 with two `next start` processes on one build. Items over 2 MB are not kept.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { unstable_cache } from "next/cache";
import { background } from "./background";

const NOTHING = "nothing kept";
const brought = new AsyncLocalStorage<{ value: unknown }>();
const slot = unstable_cache(
  async (_key: string): Promise<unknown> => {
    const b = brought.getStore();
    if (!b) throw new Error(NOTHING);
    return b.value;
  },
  ["investhepi-outside"],
  { revalidate: 86_400 },
);

/** Each trouble once per instance: a page asks several times. */
const told = new Set<string>();
const tell = (what: string, e: unknown) => {
  const s = `outside cache, ${what}: ${(e as Error).message.slice(0, 200)}`;
  if (!told.has(s)) console.error(s);
  told.add(s);
};

/** What is kept under `key`, or null: also when the cache itself fails. */
export async function getOutside<T>(key: string): Promise<T | null> {
  try {
    return ((await slot(key)) as T | undefined) ?? null;
  } catch (e) {
    if ((e as Error).message !== NOTHING) tell("read", e);
    return null;
  }
}

/** Keep `value` unless something is kept already. Returns what is kept now, or null when the cache fails. */
export async function putOutside<T>(key: string, value: T): Promise<T | null> {
  try {
    return (await brought.run({ value }, () => slot(key))) as T;
  } catch (e) {
    tell("write", e);
    return null;
  }
}

/**
 * One read for all instances per `blockMs` (V_55): tables of daily closes, posted once a day, that every fresh instance asked for again
 * while the first reader of /week waited 4 seconds, or gave up after 9 and saw no numbers. A new block starts with the copy of one of
 * the two before it, and the read follows after the reply. Only a `whole` answer is kept, so a source with a bad moment is asked again.
 */
export async function shared<T>(key: string, blockMs: number, now: number, read: () => Promise<T>, whole: (v: T) => boolean): Promise<T> {
  const block = Math.floor(now / blockMs);
  const at = (back: number) => `${key}:${block - back}`;
  const fill = async () => {
    const got = await read();
    if (whole(got)) await putOutside(at(0), got);
    return got;
  };
  const had = await getOutside<T>(at(0));
  if (had) return had;
  const old = (await getOutside<T>(at(1))) ?? (await getOutside<T>(at(2)));
  if (!old) return fill();
  await background(fill);
  return old;
}
