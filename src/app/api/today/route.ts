import { authorized, unauthorized } from "@/lib/auth";
import { priceLimited } from "@/lib/ratelimit";
import { publicReading } from "@/lib/stories/page";
import { todayData } from "@/lib/today/read";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/today → the indexes, levels, results and dividends of the page of the next 24 hours (today/read.ts). One answer for every reader and market, so where reading is open the CDN gives most of them. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const day = await todayData();
  const secs = day.missing.length ? 60 : 300;
  return Response.json(day, { headers: { "Cache-Control": publicReading() ? `public, max-age=60, s-maxage=${secs}, stale-while-revalidate=600` : "private, max-age=60" } });
}
