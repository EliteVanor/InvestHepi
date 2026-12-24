import { calTitle, calWhen } from "@/components/calendar-labels";
import { appUrl } from "@/lib/app-url";
import { authorized, unauthorized } from "@/lib/auth";
import { officialEvents } from "@/lib/calendar";
import { HOME_IDS } from "@/lib/home-id";
import { HOME_MARKETS } from "@/lib/home-markets";
import { makeT } from "@/lib/i18n";
import { icsFile } from "@/lib/ics";
import { isLang, type LangCode } from "@/lib/languages";
import { vnEvents, vnFuturesExpiry } from "@/lib/vn-events";

export const dynamic = "force-dynamic";

/** GET /api/today/ics?date=2027-01-13&title=<the event's own title>&lang=ja → one official date as a calendar file. From the typed-in lists: no outside request and no database command. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const p = new URL(req.url).searchParams;
  const [date, title] = [p.get("date") ?? "", p.get("title")];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Response.json({ error: "bad request" }, { status: 400 });
  const day = [...officialEvents(date, date, HOME_IDS.map((id) => HOME_MARKETS[id].index)).events, ...vnEvents(date, date), ...vnFuturesExpiry(date, date)];
  // The Fed's title says when projections come with it; the page asks for the decision.
  const list = day.filter((e) => e.title === title || e.title === `${title} + projections`);
  if (!list.length) return Response.json({ error: "no such event" }, { status: 404 });
  const t = makeT((isLang(p.get("lang")) ? p.get("lang") : "en") as LangCode);
  const body = icsFile(list, { title: (e) => calTitle(t, e), when: (e) => calWhen(t, e.time), url: appUrl() ?? undefined, now: new Date() });
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="investhepi-${date}.ics"`, "Cache-Control": "private, no-store" } });
}
