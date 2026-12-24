"use client";

/**
 * The stories this reader follows (lib/follows.ts), on this device and, when signed in, in the account. The device answers at once;
 * the account hears of a change three seconds after the last one. `ih-follow-sent` remembers where the two stand: nothing yet (the
 * two lists are joined at the first sign-in), "0" (this device changed something since: its list wins), "1" (the account's list wins).
 */
import { FOLLOW_KEY, FOLLOW_SENT, follow, isFollows, mergeFollows, seenUpTo, unfollow, type Follow } from "@/lib/follows";
import { isStringOrNull } from "@/lib/ls-shape";
import { lsGet, lsSet } from "./ls";
import { lsList } from "./ls-list";

const store = lsList<Follow>(FOLLOW_KEY, isFollows);
const SEND_AFTER_MS = 3000;
let send: ((list: Follow[]) => Promise<unknown>) | null = null;
let timer = 0;

const later = () => {
  if (!send) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    const list = store.read();
    send?.(list).then(() => store.read() === list && lsSet(FOLLOW_SENT, "1"), () => {});
  }, SEND_AFTER_MS);
};
function change(next: Follow[]) {
  if (next === store.read()) return true;
  if (!store.write(next)) return false;
  if (lsGet<string | null>(FOLLOW_SENT, null, isStringOrNull)) lsSet(FOLLOW_SENT, "0");
  later();
  return true;
}
const add = (f: Follow) => change(follow(store.read(), f));
const remove = (key: string) => change(unfollow(store.read(), key));
const seen = (key: string, at: string, title?: string) => change(seenUpTo(store.read(), key, at, title));

export const useFollows = () => ({ follows: store.use(), add, remove, seen });

/** Called once the account's settings are here. `put` saves the list there. */
export function syncFollows(theirs: unknown, put: (list: Follow[]) => Promise<unknown>) {
  send = put;
  const account = isFollows(theirs) ? theirs : [];
  const mine = store.read();
  const stand = lsGet<string | null>(FOLLOW_SENT, null, isStringOrNull);
  const want = stand === "1" ? account : stand === "0" ? mine : mergeFollows(mine, account);
  if (JSON.stringify(want) !== JSON.stringify(mine)) store.write(want);
  if (JSON.stringify(want) === JSON.stringify(account)) return void lsSet(FOLLOW_SENT, "1");
  lsSet(FOLLOW_SENT, "0");
  later();
}
