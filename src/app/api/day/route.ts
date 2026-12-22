import { authorized, unauthorized } from "@/lib/auth";
import { priceLimited } from "@/lib/ratelimit";
import { publicReading } from "@/lib/stories/page";
import { vnDay } from "@/lib/vn-day";

export const dynamic = "force-dynamic";

/**
 * GET /api/day → the numbers of the "Today in Vietnam" card (vn-day.ts). The same for every reader, so where reading is
 * open the CDN answers most of them; while a source is out, only for a minute.
 */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const day = await vnDay();
  const secs = day.missing.length ? 60 : 300;
  return Response.json(day, { headers: { "Cache-Control": publicReading() ? `public, max-age=60, s-maxage=${secs}, stale-while-revalidate=600` : "private, max-age=60" } });
}
