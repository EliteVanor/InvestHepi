import { slower } from "./saver";

/** The first new try after a failure; the next ones wait twice as long each. */
export const SOON_MS = 20_000;

/**
 * Load now, then every `everyMs` while the page is looked at (`slower` when saving data). After a failure the next try comes after 20
 * seconds, then 40, 80, never later than usual (V_55: an address over its limit of prices a minute waited 5 minutes for the next try,
 * with "the numbers did not load" on the page). `load` says whether an answer came. Returns the stop.
 */
export function keepAsking(load: () => Promise<boolean>, everyMs: number): () => void {
  let timer: ReturnType<typeof setTimeout>;
  let over = false;
  let soon = SOON_MS;
  const run = async (always = false) => {
    let wait = slower(everyMs);
    if (always || document.visibilityState === "visible") {
      if (await load()) soon = SOON_MS;
      else {
        wait = Math.min(soon, wait);
        soon *= 2;
      }
    }
    if (!over) timer = setTimeout(run, wait);
  };
  void run(true);
  return () => {
    over = true;
    clearTimeout(timer);
  };
}
