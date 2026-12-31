/**
 * Who is calling, as far as a request says: the network address, and counters in this instance's memory that cost no store command.
 * Imports nothing, so that the password check (auth.ts) can count too.
 */
/** The caller's address as the platform reports it (Vercel sets these), or "unknown". */
export function clientIp(req: Request): string {
  const h = req.headers;
  const ip = h.get("x-real-ip") || h.get("x-vercel-forwarded-for") || h.get("x-forwarded-for")?.split(",")[0] || "";
  return ip.trim().slice(0, 64).replace(/[^0-9a-fA-F:.]/g, "") || "unknown";
}

/** The key a caller is limited by: an IPv4 address, or an IPv6 address's /64 (one household gets billions of addresses). */
export function ipKey(req: Request): string {
  const ip = clientIp(req);
  if (!ip.includes(":")) return ip;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  const [h, t] = ip.split("::");
  const head = h ? h.split(":") : [];
  const tail = t ? t.split(":") : [];
  const fill = ip.includes("::") ? Array(Math.max(0, 8 - head.length - tail.length)).fill("0") : [];
  const groups = [...head, ...fill, ...tail].map((x) => x.toLowerCase().replace(/^0+(?=.)/, ""));
  return `${groups.slice(0, 4).join(":")}::/64`;
}

/**
 * In-memory counters, per server instance: no store commands. Good enough to stop hammering. An entry knows when its own window ends, so
 * that counts per minute and per day can share the map.
 */
const mem = new Map<string, { until: number; n: number }>();
const MEM_MOST = 20_000;
export function memHit(name: string, req: Request, limit: number, windowSec: number, now = new Date()): { ok: boolean; retryAfterSec: number } {
  const at = now.getTime();
  const until = (Math.floor(at / (windowSec * 1000)) + 1) * windowSec * 1000;
  const key = `${name}:${ipKey(req)}`;
  const cur = mem.get(key);
  const e = cur && cur.until === until ? cur : { until, n: 0 };
  e.n++;
  if (!cur && mem.size >= MEM_MOST) {
    for (const [k, v] of mem) if (v.until <= at) mem.delete(k);
    // Still full: that many addresses at once are no readers. The oldest entries go.
    for (const k of mem.keys()) if (mem.size < MEM_MOST * 0.9) break; else mem.delete(k);
  }
  mem.set(key, e);
  return { ok: e.n <= limit, retryAfterSec: Math.max(1, Math.ceil((until - at) / 1000)) };
}

const most = (env: string, or: number) => Number(process.env[env]) || or;
/**
 * V_62: what one address may ask of the reading routes, before anything is read. Far above a class of 30 behind one school address (a page
 * view asks about 15 times, and the CDN answers most of those): it is there for a script, since every such request can cost the free
 * database a command or two.
 */
export function callerLimited(req: Request): Response | null {
  const a = memHit("all:min", req, most("CALLER_PER_MIN", 600), 60);
  const b = memHit("all:day", req, most("CALLER_PER_DAY", 10_000), 86400);
  const no = !b.ok ? b : !a.ok ? a : null;
  return no && Response.json({ error: "slow down" }, { status: 429, headers: { "Retry-After": String(no.retryAfterSec), "Cache-Control": "no-store" } });
}

/** V_62: different wrong passwords from one address. A page that asks with an old one again and again counts once. */
const GUESSES_MOST = 10;
const GUESS_MS = 10 * 60_000;
const guesses = new Map<string, { until: number; tried: Set<string> }>();
export function guessedTooOften(req: Request, now = Date.now()): boolean {
  const had = guesses.get(ipKey(req));
  return !!had && had.until > now && had.tried.size >= GUESSES_MOST;
}
export function noteGuess(req: Request, wrong: string, now = Date.now()): void {
  const key = ipKey(req);
  const had = guesses.get(key);
  const mine = had && had.until > now ? had : { until: now + GUESS_MS, tried: new Set<string>() };
  mine.tried.add(wrong);
  guesses.set(key, mine);
  if (guesses.size > 2000) for (const [k, v] of guesses) if (v.until <= now || guesses.size > 4000) guesses.delete(k);
}

/**
 * An account is a hash of the address, so the address must be proven: Google says whether it is (`email_verified`). Without that nobody
 * gets in, since they could be entering somebody else's account. Google's sign-in token has a boolean; other places of theirs write "true".
 */
export const provenAddress = (account?: { provider: string } | null, profile?: { email?: string | null; email_verified?: unknown } | null): boolean =>
  account?.provider === "google" && !!profile?.email && (profile.email_verified === true || profile.email_verified === "true");
