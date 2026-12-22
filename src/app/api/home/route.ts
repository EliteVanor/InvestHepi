import { authorized, unauthorized } from "@/lib/auth";
import { homeDay } from "@/lib/home-day";
import { isHomeId } from "@/lib/home-id";
import { priceLimited } from "@/lib/ratelimit";
import { publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

/** GET /api/home?market=jp → a home market's index, currency, large companies and headlines (home-day.ts). The same for every reader of that market, so where reading is open the CDN answers most of them. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const market = new URL(req.url).searchParams.get("market");
  if (!isHomeId(market)) return Response.json({ error: "bad request" }, { status: 400 });
  const day = await homeDay(market);
  const secs = day.missing.length ? 60 : 300;
  return Response.json(day, { headers: { "Cache-Control": publicReading() ? `public, max-age=60, s-maxage=${secs}, stale-while-revalidate=600` : "private, max-age=60" } });
}
