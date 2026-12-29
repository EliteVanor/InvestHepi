/**
 * V_62: what "delete my account" does (the privacy page promises it within 30 days of an email). Everything under the reader's own prefix, the
 * reader's lines in the lists for everybody, and, when nobody else follows the same words and tickers, what was written for that list: its
 * briefings, headlines, calls and predictions carry the names the reader typed. The owner's account has no prefix and is never deleted here.
 * Not reachable from the site: `scripts/forget-reader.ts` runs it.
 */
import { OWNER, withUser } from "./context";
import { currentInterestSet } from "./interests";
import { SENT_KEY, SUBS_KEY } from "./morning-mail";
import { ACTIVE_KEY } from "./headlines";
import { delJSON, getJSON, keysWith, noMemo, setJSON, storeDown } from "./store";
import { listUsers, uidFor } from "./users";

export interface Forgotten {
  uid: string;
  /** Whether the reader stands in the list of accounts. */
  known: boolean;
  /** Keys deleted whole (or that would be). */
  keys: string[];
  /** Lists for everybody that the reader's line leaves. */
  lists: string[];
  /** Somebody else follows the same words and tickers: what was written for them stays. */
  sharedSet: boolean;
}

/** Lists by reader: { <uid>: ... }. */
const BY_READER = [SUBS_KEY, SENT_KEY];

const hashOf = (uid: string) => withUser(uid, async () => (await currentInterestSet()).hash);

/** Without `really` it only says what it would delete. Throws when the store does not answer, or answers no more on the way: then run it again. */
export async function forgetReader(email: string, really = false): Promise<Forgotten> {
  const uid = uidFor(email);
  if (uid === OWNER) throw new Error("This is the owner's account: its data is the site's own and is not deleted here.");
  return noMemo(async () => {
    const users = await listUsers();
    const own = await keysWith({ prefix: `u:${uid}:` });
    const known = users.some((u) => u.uid === uid);
    // Without an own list the reader follows the default one, which visitors and new readers share.
    const hash = await hashOf(uid);
    const others = await Promise.all([OWNER, "nobody", ...users.map((u) => u.uid).filter((x) => x !== uid)].map(hashOf));
    const sharedSet = others.includes(hash);
    const keys = [...own, ...(sharedSet ? [] : await keysWith({ part: hash }))];
    const byReader = await Promise.all(BY_READER.map((k) => getJSON<Record<string, unknown>>(k)));
    const active = await getJSON<Record<string, unknown>>(ACTIVE_KEY);
    const lists = [...(known ? ["users"] : []), ...BY_READER.filter((_, i) => byReader[i] && uid in byReader[i]!), ...(!sharedSet && active && hash in active ? [ACTIVE_KEY] : [])];
    const answers = () => {
      const down = storeDown();
      if (down) throw new Error(`The database does not answer (${down.error}). Nothing is certain: run this again later.`);
    };
    answers();
    if (really) {
      for (const k of keys) await delJSON(k);
      if (lists.includes("users")) await setJSON("users", users.filter((u) => u.uid !== uid));
      for (const [i, k] of BY_READER.entries()) if (lists.includes(k)) await setJSON(k, Object.fromEntries(Object.entries(byReader[i]!).filter(([u]) => u !== uid)));
      if (lists.includes(ACTIVE_KEY)) await setJSON(ACTIVE_KEY, Object.fromEntries(Object.entries(active!).filter(([h]) => h !== hash)));
      answers();
    }
    return { uid, known, keys, lists, sharedSet };
  });
}
