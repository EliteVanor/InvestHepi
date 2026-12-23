import { authorized, unauthorized } from "@/lib/auth";
import { priceLimited } from "@/lib/ratelimit";
import { stockDay } from "@/lib/stock/facts";
import { whoIs } from "@/lib/stock/who";
import { publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/stock?symbol=PNJ.VN → the numbers of a company's page (stock/facts.ts). Asked by the page in the browser, so a crawler that reads only the page starts no price request. The same for every reader. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req);
  if (limited) return limited;
  const w = await whoIs(new URL(req.url).searchParams.get("symbol") ?? "", () => true);
  if (w.kind !== "ok") return w.kind === "unsure" ? Response.json({ error: "no answer" }, { status: 503 }) : Response.json({ error: "not found" }, { status: 404 });
  const day = await stockDay(w.who);
  return Response.json(day, { headers: { "Cache-Control": publicReading() ? `public, max-age=30, s-maxage=${day.missing.length ? 45 : 60}, stale-while-revalidate=300` : "private, max-age=30" } });
}
