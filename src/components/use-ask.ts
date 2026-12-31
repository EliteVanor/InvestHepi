import { useEffect, useState } from "react";
import { keepAsking } from "@/lib/ask-again";
import { noAnswer, saveDay, savedDay } from "@/lib/offline";
import { usePrefs } from "./prefs";

/** `saved`: the copy this device kept, because there is no network. */
export type Got<D> = { d: D; saved?: true } | "failed" | null;
/** The answer alone. */
export const dataOf = <D>(g: Got<D>): D | null => (g && g !== "failed" ? g.d : null);

/** One answer, asked again while the page is looked at. With a `key` it is kept on the device, each number with its own date. */
export function useAsk<D extends { at: string; missing: unknown[] }>(path: string | null, key: string | null, everyMs: number): Got<D> {
  const { api } = usePrefs();
  const [got, setGot] = useState<{ path: string; v: Got<D> } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    const stop = keepAsking(
      () =>
        api<D>(path).then(
          (d) => {
            if (live) {
              setGot({ path, v: { d } });
              if (key) void saveDay(key, d);
            }
            return true;
          },
          async (e) => {
            const d = key && noAnswer(e) ? await savedDay<D>(key) : null;
            if (live) setGot((had) => (had?.path === path && had.v && had.v !== "failed" ? had : { path, v: d ? { d, saved: true } : "failed" }));
            return false;
          },
        ),
      everyMs,
    );
    return () => {
      live = false;
      stop();
    };
  }, [api, path, key, everyMs]);
  return got?.path === path ? got.v : null;
}
