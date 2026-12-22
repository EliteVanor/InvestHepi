/**
 * V_36: the "New to investing?" line on the front page. For a device that never read anything here; it goes away once
 * used or closed, and by itself after three days. Kept on the device only (`ih-new`: when it was first shown, or "done").
 */
export const NEW_HERE_MS = 3 * 86400_000;
export const NEW_HERE_DONE = "done";

/** What to do with a device: `kept` is `ih-new`, `readBefore` whether anything else here was ever read on it. Returns what to keep, too. */
export function newHere(kept: string | null, readBefore: boolean, now: number): { show: boolean; keep: string } {
  if (kept === null) return readBefore ? { show: false, keep: NEW_HERE_DONE } : { show: true, keep: new Date(now).toISOString() };
  const since = now - Date.parse(kept);
  return since >= 0 && since < NEW_HERE_MS ? { show: true, keep: kept } : { show: false, keep: NEW_HERE_DONE };
}
