"use client";

/** The saved stories of this device (lib/saved-stories.ts), the same list for every part of the page that shows them. */
import { useCallback, useSyncExternalStore } from "react";
import { SAVED_KEY, drop, isSavedStories, keep, type SavedStory } from "@/lib/saved-stories";
import { lsGet, lsSet } from "./ls";

const NONE: SavedStory[] = [];
let list: SavedStory[] | null = null;
const heard = new Set<() => void>();

const read = () => (list ??= lsGet<SavedStory[]>(SAVED_KEY, NONE, isSavedStories));
function forget(e: StorageEvent) {
  // Another tab saved or removed one (key null: everything was cleared).
  if (e.key !== null && e.key !== SAVED_KEY) return;
  list = null;
  heard.forEach((f) => f());
}
function listen(f: () => void) {
  if (!heard.size) window.addEventListener("storage", forget);
  heard.add(f);
  return () => {
    heard.delete(f);
    if (!heard.size) window.removeEventListener("storage", forget);
  };
}

export function useSavedStories() {
  const saved = useSyncExternalStore(listen, read, () => NONE);
  /** false when the browser keeps nothing (private mode, storage full). */
  const write = useCallback((next: SavedStory[]) => {
    if (!lsSet(SAVED_KEY, next)) return false;
    list = next;
    heard.forEach((f) => f());
    return true;
  }, []);
  return {
    saved,
    add: useCallback((s: SavedStory) => write(keep(read(), s)), [write]),
    /** The whole list at once (a file was added). */
    replace: write,
    remove: useCallback((id: string) => write(drop(read(), id)), [write]),
  };
}
