/**
 * V_50: writes the briefing that is kept outside the database (spare.ts says when that is allowed and why).
 *
 * Without a database there is no true lock. Before AI is asked, a claim is kept under the turn's key and read again two seconds later, and
 * whoever comes later sees it. Two instances that ask in the same instant, or in two regions, may both go on: that costs one briefing more.
 * What bounds the cost in every case is the small allowance of each process, and if a claim cannot be read back, no AI is asked at all.
 */
import { randomUUID } from "node:crypto";
import type { SharedSection } from "./config";
import { getOutside, putOutside } from "./keep-outside";
import { buildAlone } from "./pipeline";
import { forgetRead, type Kept, newestSpare, readKept, SPARE_EVERY_MS, spareAllowed, spareBriefing, textKey, turnOf } from "./spare";
import { leaveNoTrace, storeDown } from "./store";
import { translateDigest } from "./translate";
import type { Digest } from "./types";

/** A run that failed is tried once more in the same six hours, after this long. */
const AGAIN_MS = 30 * 60_000;
const TRIES = 2;
/** Requests to a model per process in six hours, for all sections (a briefing is one, and one more for each model that fails). */
export const SPARE_REQUESTS = 12;
/** The same for translations, which take several requests each and are made only when a reader of that language asks. */
export const SPARE_TR_REQUESTS = 40;
/** Between a claim and reading it back (tests set it to 0). */
export const spareClock = { settleMs: 2_000 };

interface Claim {
  id: string;
  at: number;
}
const claimKey = (what: string, turn: number, n: number) => `claim:${what}:${turn}:${n}`;

const running = new Map<SharedSection, Promise<SpareResult>>();
const asked = { turn: -1, n: 0, tr: 0 };
const newTurn = (turn: number) => void (asked.turn !== turn && Object.assign(asked, { turn, n: 0, tr: 0 }));
export type SpareResult = "off" | "kept" | "claimed" | "spent" | "failed" | "written";

/** Write the next one if it is time. Runs after a reply: nobody waits for it. Never throws. */
export function writeSpare(section: SharedSection, now = Date.now()): Promise<SpareResult> {
  if (!spareAllowed() || !storeDown()) return Promise.resolve("off");
  const had = running.get(section);
  if (had) return had;
  const job = write(section, now)
    .catch((e): SpareResult => (console.error(`spare briefing ${section}:`, (e as Error).message.slice(0, 300)), "failed"))
    .finally(() => running.delete(section));
  running.set(section, job);
  return job;
}

/** `may`: asked when the claim is free, before it is taken. A no leaves it free for the next reader. */
async function claim(what: string, turn: number, now: number, may: () => Promise<boolean> = async () => true): Promise<"mine" | "claimed" | "spent"> {
  for (let n = 1; n <= TRIES; n++) {
    const key = claimKey(what, turn, n);
    const had = await getOutside<Claim>(key);
    if (had) {
      if (now - had.at < AGAIN_MS) return "claimed";
      continue;
    }
    if (!(await may().catch(() => false))) return "spent";
    const id = randomUUID();
    await putOutside<Claim>(key, { id, at: now });
    await new Promise((r) => setTimeout(r, spareClock.settleMs));
    return (await getOutside<Claim>(key))?.id === id ? "mine" : "claimed";
  }
  return "spent";
}

async function write(section: SharedSection, now: number): Promise<SpareResult> {
  const last = await newestSpare(section, now);
  if (last && now - last.at < SPARE_EVERY_MS) return "kept";
  const turn = turnOf(now);
  newTurn(turn);
  if (asked.n >= SPARE_REQUESTS) return "spent";
  const got = await claim(section, turn, now);
  if (got !== "mine") return got;
  const digest = await leaveNoTrace(() => asked.n < SPARE_REQUESTS && ++asked.n > 0, () => buildAlone(section, new Date(now)));
  if (digest.provider === "rules" || !digest.stories?.length) {
    console.warn(`spare briefing ${section}: no AI (${digest.providerNote?.slice(0, 300)})`);
    return "failed";
  }
  const kept = await putOutside<Kept>(textKey(section, turn), { at: now, digest: { ...digest, noMemory: true } });
  return kept ? "written" : "failed";
}

const translating = new Map<string, Promise<Digest | null>>();
/** The kept briefing in `lang`, translated once for everybody who reads it. As written when it cannot be had now. `onSpend` counts it against the reader's day. */
export async function spareIn(section: SharedSection, lang: string, onSpend: () => Promise<boolean>, now = Date.now()): Promise<Digest | null> {
  const shown = await spareBriefing(section, now, lang);
  if (!shown || shown.language === lang) return shown;
  const k = await newestSpare(section, now);
  if (!k) return shown;
  const key = textKey(section, turnOf(k.at), lang);
  const had = translating.get(key) ?? translateOnce(section, lang, key, k, onSpend, now).finally(() => translating.delete(key));
  translating.set(key, had);
  return (await had) ?? shown;
}
async function translateOnce(section: SharedSection, lang: string, key: string, k: Kept, onSpend: () => Promise<boolean>, now: number): Promise<Digest | null> {
  newTurn(turnOf(now));
  if (asked.tr >= SPARE_TR_REQUESTS || (await claim(`${section}:${lang}`, turnOf(k.at), now, onSpend)) !== "mine") return (await readKept(key))?.digest ?? null;
  const digest = await leaveNoTrace(() => asked.tr < SPARE_TR_REQUESTS && ++asked.tr > 0, () => translateDigest(k.digest, lang, 45_000));
  return (await putOutside<Kept>(key, { at: k.at, digest }))?.digest ?? digest;
}

/** Tests: a fresh process. */
export function forgetSpare() {
  forgetRead();
  running.clear();
  translating.clear();
  newTurn(-1);
}
