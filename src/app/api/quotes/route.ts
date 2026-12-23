import { SYMBOL_RE } from "@/lib/symbols";
import { authorized, unauthorized } from "@/lib/auth";
import { noteStrange, priceLimited, strangeLimited } from "@/lib/ratelimit";
import { currentQuotes, QUOTES_MOST } from "@/lib/quote";

export const dynamic = "force-dynamic";

/** Current quotes (quote.ts) for the strip, watchlist, portfolio and heatmap; `windows=1` adds 5D/1M. The per-address limit is counted in memory. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req) ?? strangeLimited(req);
  if (limited) return limited;
  const raw = new URL(req.url).searchParams.get("symbols") ?? "";
  const symbols = raw.split(",").map((s) => s.trim().toUpperCase()).filter((s) => SYMBOL_RE.test(s));
  if (!symbols.length) return Response.json({ quotes: [] });
  const windows = new URL(req.url).searchParams.get("windows") === "1";
  const quotes = await currentQuotes(symbols, { windows });
  noteStrange(req, symbols.slice(0, QUOTES_MOST).filter((s) => !quotes.some((q) => q.symbol === s)));
  return Response.json({ quotes, at: Date.now() }, { headers: { "Cache-Control": "private, max-age=10" } });
}
