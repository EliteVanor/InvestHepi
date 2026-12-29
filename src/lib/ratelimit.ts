/** Limits per person and per address: daily counters in the store, and quick ones in this instance's memory (caller.ts). */
import { ipKey, memHit } from "./caller";
import { SYMBOL_LABELS } from "./symbols";
import { ALIASES } from "./tickers";
import { currentUid, OWNER, ukey } from "./context";
import { getJSON, incrWindow, setJSON } from "./store";
import { dayIn, NY } from "./dates";
import { userAiBusy } from "./llm/models";

export { clientIp, ipKey, memHit } from "./caller";

const dayKey = (name: string, now: Date) => ukey(`rl:${name}:${dayIn(NY, now)}`);
/** Counters this instance has seen full, and at which limit: asking again costs no store command. */
const full = new Map<string, number>();

/**
 * One use of `name` by the current person, if today's limit allows it. The store counts (one INCR), so requests sent at the same moment each
 * get their own number: with a read and then a write, all of them read "none used yet" and passed (V_62).
 */
export async function hit(name: string, limitPerDay: number, now = new Date()): Promise<{ ok: boolean; used: number; limit: number }> {
  const key = dayKey(name, now);
  const no = { ok: false, used: limitPerDay, limit: limitPerDay };
  if ((full.get(key) ?? 0) >= limitPerDay) return no;
  const used = await incrWindow(key, 2 * 86400);
  if (used <= limitPerDay) return { ok: true, used, limit: limitPerDay };
  if (full.size > 5000) full.clear();
  full.set(key, limitPerDay);
  return no;
}

/** Today's count without spending one. */
export async function peek(name: string, limitPerDay: number, now = new Date()): Promise<{ used: number; limit: number; left: number }> {
  const used = Math.min(limitPerDay, Number(await getJSON<number>(dayKey(name, now))) || 0);
  return { used, limit: limitPerDay, left: limitPerDay - used };
}

export const limits = {
  ask: () => Number(process.env.ASK_DAILY_LIMIT) || 60,
  /** Admin's refresh button (best model). */
  refresh: () => Number(process.env.REFRESH_DAILY_LIMIT) || 10,
  /** Users' refresh button for My Interests (Flash-Lite), and the wait between presses. */
  userRefresh: () => Number(process.env.USER_REFRESH_DAILY_LIMIT) || 5,
  userRefreshGapMin: () => Number(process.env.USER_REFRESH_GAP_MIN) || 90,
  /** Fresh rule-based copies per user per day (no AI, so generous). */
  rules: () => Number(process.env.RULES_DAILY_LIMIT) || 30,
  /** Background briefings per user per day: a new set's first one, and the catch-up after an absence. */
  autogen: () => Number(process.env.AUTOGEN_DAILY_LIMIT) || 6,
  /** Price routes per address per minute (a page polls a few times a minute). */
  pricePerMin: () => Number(process.env.PRICE_IP_PER_MIN) || 90,
  /** Translations a signed-out visitor can start per address per day (the shared TRANSLATE_DAILY_LIMIT stays as the outer cap). */
  translateIp: () => Number(process.env.TRANSLATE_IP_DAILY_LIMIT) || 10,
  /** Headline translation batches a signed-out visitor can start per address per day. */
  headlineIp: () => Number(process.env.HEADLINE_TRANSLATE_IP_DAILY_LIMIT) || 30,
  /** "Simpler words" rewrites one address can start per day (SIMPLER_DAILY_LIMIT stays the outer cap). */
  simplerIp: () => Number(process.env.SIMPLER_IP_DAILY_LIMIT) || 6,
  /** "Send test email" presses per person per day. */
  alertTest: () => Number(process.env.ALERT_TEST_DAILY_LIMIT) || 3,
};

/** Counts one background briefing against the caller's daily cap; false when it is reached, and (nothing counted) while visitor-triggered AI work is paused for the day because every model in the chain is past its ceiling. */
export const autogenAllowed = async () => (currentUid() === OWNER || !(await userAiBusy("userAuto"))) && (await hit("autogen", limits.autogen())).ok;

/** A user's refresh-button state: presses left today and when the next one is allowed. */
export async function userRefreshQuota(now = new Date()): Promise<{ left: number; limit: number; nextAt: string | null }> {
  const q = await peek("refresh-user", limits.userRefresh(), now);
  const last = await getJSON<{ at: string }>(ukey("rl:refresh-user:last"));
  const next = last ? new Date(new Date(last.at).getTime() + limits.userRefreshGapMin() * 60_000) : null;
  return { left: q.left, limit: q.limit, nextAt: next && next > now ? next.toISOString() : null };
}

export async function markUserRefresh(now = new Date()): Promise<void> {
  await setJSON(ukey("rl:refresh-user:last"), { at: now.toISOString() });
}

/* ------------------------------------------------------------ per IP */

/** Per-address daily/other counter in the store: one pipeline (INCR + EXPIRE, one request) per call. For rare paid actions. */
export async function ipHit(name: string, req: Request, limit: number, windowSec: number, now = new Date()): Promise<{ ok: boolean; used: number; retryAfterSec: number }> {
  const win = Math.floor(now.getTime() / (windowSec * 1000));
  const used = await incrWindow(`rl:ip:${name}:${ipKey(req)}:${win}`, windowSec + 5).catch(() => 0); // a store hiccup lets the request through
  return { ok: used <= limit, used, retryAfterSec: Math.max(1, Math.ceil(((win + 1) * windowSec * 1000 - now.getTime()) / 1000)) };
}

/** Price routes (/api/quotes, /api/chart): requests per address per minute, counted in memory (no Redis commands). `name`: search counts on its own, so typing never uses up a reader's prices. */
export function priceLimited(req: Request, name: "px" | "find" = "px"): Response | null {
  const r = memHit(name, req, limits.pricePerMin(), 60);
  return r.ok ? null : Response.json({ error: "slow down" }, { status: 429, headers: { "Retry-After": String(r.retryAfterSec) } });
}

/**
 * V_41: symbols nobody could price, per address. A reader's screens hold a fixed set, even when a source is down; somebody walking
 * through made-up symbols does not, and each of those asks up to five sources. Over the limit the address waits for the next window.
 */
const STRANGE_MOST = 200;
const STRANGE_MS = 10 * 60_000;
const strange = new Map<string, { until: number; symbols: Set<string> }>();
export function strangeLimited(req: Request, now = Date.now()): Response | null {
  const had = strange.get(ipKey(req));
  if (!had || had.until <= now || had.symbols.size < STRANGE_MOST) return null;
  return Response.json({ error: "slow down" }, { status: 429, headers: { "Retry-After": String(Math.ceil((had.until - now) / 1000)) } });
}
export function noteStrange(req: Request, symbols: string[], now = Date.now()): void {
  const key = ipKey(req);
  const had = strange.get(key);
  const mine = had && had.until > now ? had : { until: now + STRANGE_MS, symbols: new Set<string>() };
  // Symbols on our own lists are no guesses, even while their source is down.
  for (const s of symbols) if (!SYMBOL_LABELS[s] && !ALIASES[s] && mine.symbols.size < STRANGE_MOST) mine.symbols.add(s);
  if (!mine.symbols.size) return;
  strange.set(key, mine);
  if (strange.size > 2000) for (const [k, v] of strange) if (v.until <= now || strange.size > 4000) strange.delete(k);
}
