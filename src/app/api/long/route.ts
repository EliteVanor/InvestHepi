import { authorized, unauthorized } from "@/lib/auth";
import { longSeries } from "@/lib/long/read";
import { isLongId, isRateId } from "@/lib/long/series";
import { priceLimited } from "@/lib/ratelimit";
import { publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/long?series=vnindex|sp500|gold|dollar|rate-EUR... → decades of values (long/read.ts). The same for everybody, so where reading is open the CDN keeps it for an hour. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const id = new URL(req.url).searchParams.get("series");
  if (!isLongId(id) && !isRateId(id)) return Response.json({ error: "bad request" }, { status: 400 });
  const r = await longSeries(id);
  if (!r) return Response.json({ error: "no answer" }, { status: 503, headers: { "Cache-Control": publicReading() ? "public, max-age=30, s-maxage=60" : "no-store" } });
  return Response.json(r, { headers: { "Cache-Control": publicReading() ? "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" : "private, max-age=600" } });
}
