import { SYMBOL_RE } from "@/lib/symbols";
import { authorized, unauthorized } from "@/lib/auth";
import { noteStrange, priceLimited, strangeLimited } from "@/lib/ratelimit";
import { CHART_RANGES, type ChartRange } from "@/lib/chart";
import { chartWithQuote } from "@/lib/quote";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req) ?? strangeLimited(req);
  if (limited) return limited;
  const p = new URL(req.url).searchParams;
  const symbol = (p.get("symbol") ?? "").toUpperCase();
  const range = (p.get("range") ?? "1d") as ChartRange;
  if (!SYMBOL_RE.test(symbol)) return Response.json({ error: "bad symbol" }, { status: 400 });
  if (!CHART_RANGES.includes(range)) return Response.json({ error: "bad range" }, { status: 400 });
  try {
    return Response.json(await chartWithQuote(symbol, range), { headers: { "Cache-Control": "private, max-age=10" } });
  } catch (e) {
    noteStrange(req, [symbol]);
    console.error("chart failed:", symbol, range, (e as Error).message);
    return Response.json({ error: "Chart unavailable" }, { status: 502 });
  }
}
