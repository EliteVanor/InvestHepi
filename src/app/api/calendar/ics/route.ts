import { appUrl } from "@/lib/app-url";
import { calTitle, calWhen } from "@/components/calendar-labels";
import { getCalendar } from "@/lib/calendar";
import { SECTION_GROUPS } from "@/lib/config";
import { makeT } from "@/lib/i18n";
import { icsFile } from "@/lib/ics";
import { loadInterests } from "@/lib/interests";
import { isLang, type LangCode } from "@/lib/languages";
import { linkSection } from "@/lib/stories/link";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";

/**
 * GET /api/calendar/ics?section=us&lang=vi → that tab's upcoming events as a calendar file (the same list
 * /api/calendar gives). `&date=2026-12-24&title=<the event's own title>`: that one event.
 */
export async function GET(req: Request) {
  return gate(req, {}, async () => {
    const p = new URL(req.url).searchParams;
    const shared = linkSection(p.get("section"));
    const q = p.get("lang");
    const t = makeT((isLang(q) ? q : "en") as LangCode);
    const { events } = await getCalendar(shared ? SECTION_GROUPS[shared] : await loadInterests());
    const [date, title] = [p.get("date"), p.get("title")];
    const list = date || title ? events.filter((e) => e.date === date && e.title === title) : events;
    if (!list.length) return Response.json({ error: "no such event" }, { status: 404 });
    const body = icsFile(list, { title: (e) => calTitle(t, e), when: (e) => calWhen(t, e.time), url: appUrl() ?? undefined, now: new Date() });
    return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="investhepi${date ? `-${list[0].date}` : ""}.ics"`, "Cache-Control": "private, no-store" } });
  });
}
