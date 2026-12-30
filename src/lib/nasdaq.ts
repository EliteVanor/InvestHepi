/**
 * Nasdaq's public API, the one door for prices, the earnings calendar and the search. It refuses cloud servers since about Dec 15 2026, by a reset,
 * by silence or with a 403. Then it rests 5 minutes on this instance, and is tried again after that, so it serves as the fallback once it answers.
 * What it does not know (a wrong asset class) comes as a 200 without data, so that never starts the pause.
 */
import { PRICE_WAIT_MS, refuses, SourceRest } from "./source-rest";
import { USER_AGENT } from "./user-agent";

const rest = new SourceRest(5 * 60_000);

/** GET a path of api.nasdaq.com. Throws while it rests and when it does not answer. */
export async function nasdaqGet(path: string, ms = PRICE_WAIT_MS): Promise<Response> {
  if (rest.on) throw new Error("nasdaq resting");
  let res: Response;
  try {
    res = await fetch(`https://api.nasdaq.com${path}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json, text/plain, */*" }, cache: "no-store", signal: AbortSignal.timeout(ms) });
  } catch (e) {
    rest.unanswered();
    throw new Error(`nasdaq unreachable: ${(e as Error).message.slice(0, 40)}`);
  }
  if (refuses(res.status)) rest.refused();
  return res;
}

/** Tests only. */
export const resetNasdaq = () => rest.clear();
