"use client";

/** The saved stories of this device (lib/saved-stories.ts), the same list for every part of the page that shows them. */
import { SAVED_KEY, drop, isSavedStories, keep, type SavedStory } from "@/lib/saved-stories";
import { lsList } from "./ls-list";

const store = lsList<SavedStory>(SAVED_KEY, isSavedStories);
const add = (s: SavedStory) => store.write(keep(store.read(), s));
const remove = (id: string) => store.write(drop(store.read(), id));

/** `add`, `replace` (the whole list at once: a file was added) and `remove` are false when the browser keeps nothing. */
export const useSavedStories = () => ({ saved: store.use(), add, replace: store.write, remove });
