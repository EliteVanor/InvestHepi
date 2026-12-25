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

/** What is kept under `key`, or null: also when the cache itself fails. */
export async function getOutside<T>(key: string): Promise<T | null> {
  try {
    return ((await slot(key)) as T | undefined) ?? null;
  } catch (e) {
    if ((e as Error).message !== NOTHING) console.error("outside cache, read:", (e as Error).message.slice(0, 200));
    return null;
  }
}

/** Keep `value` unless something is kept already. Returns what is kept now, or null when the cache fails. */
export async function putOutside<T>(key: string, value: T): Promise<T | null> {
  try {
    return (await brought.run({ value }, () => slot(key))) as T;
  } catch (e) {
    console.error("outside cache, write:", (e as Error).message.slice(0, 200));
    return null;
  }
}
