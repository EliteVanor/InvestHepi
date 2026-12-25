/**
 * V_48: the list of corrections of all shared sections, `corrections`, 30 days (fixes.ts has the rules). A run writes it only when a card
 * changed what it had said: one read and one write then, nothing on other runs. Read with a briefing in the same MGET, and by the page
 * `/corrections` once in 5 minutes.
 */
import { getJSON, setJSON } from "../store";
import { addFixes, type Correction, FIX_DAYS } from "./fixes";

export const CORRECTIONS_KEY = "corrections";
export const loadCorrections = () => getJSON<Correction[]>(CORRECTIONS_KEY);

/** Never throws in a run: the cards are saved, and each one carries its own correction. */
export async function keepCorrections(add: Correction[], now: Date): Promise<void> {
  try {
    await addCorrections(add, now);
  } catch (e) {
    console.error("corrections failed:", (e as Error).message);
  }
}
export async function addCorrections(add: Correction[], now: Date): Promise<Correction[]> {
  const list = addFixes(await loadCorrections(), add, now);
  await setJSON(CORRECTIONS_KEY, list, FIX_DAYS * 86400);
  return list;
}
