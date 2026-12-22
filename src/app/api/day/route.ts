import { authorized, unauthorized } from "@/lib/auth";
import { priceLimited } from "@/lib/ratelimit";
import { publicReading } from "@/lib/stories/page";
import { usDay } from "@/lib/us-day";
import { vnDay } from "@/lib/vn-day";

export const dynamic = "force-dynamic";

/**
 * GET /api/day?market=vn|us → the numbers of the "Today in Vietnam" and "Today in the US" cards (vn-day.ts, us-day.ts). The same for every reader, so where reading is
 * open the CDN answers most of them; while a source is out, only for a minute.
 */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const market = new URL(req.url).searchParams.get("market");
  if (market !== "vn" && market !== "us") return Response.json({ error: "bad request" }, { status: 400 });
  const day = await (market === "vn" ? vnDay() : usDay());
  const secs = day.missing.length ? 60 : 300;
  return Response.json(day, { headers: { "Cache-Control": publicReading() ? `public, max-age=60, s-maxage=${secs}, stale-while-revalidate=600` : "private, max-age=60" } });
}
