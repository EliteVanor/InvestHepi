import { ipHit } from "@/lib/ratelimit";
import { parseReport, REPORT_IP_DAILY_LIMIT, saveReport } from "@/lib/reports";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";

/**
 * POST /api/report {section, storyId, title, kind: fact|translation|other, note?, lang} → { ok: true }.
 * "Report a problem" on a story card. Open to signed-out readers (anyone can spot a wrong fact), limited
 * per address a day and app-wide a day (reports.ts). The admin reads them in Status.
 */
export async function POST(req: Request) {
  return gate(req, { saves: true }, async () => {
    const now = new Date();
    const report = parseReport(await req.json().catch(() => null), now);
    if (!report) return Response.json({ error: "bad request" }, { status: 400 });
    const hit = await ipHit("report", req, REPORT_IP_DAILY_LIMIT, 86_400, now);
    if (!hit.ok) return Response.json({ error: "limit" }, { status: 429, headers: { "Retry-After": String(hit.retryAfterSec) } });
    if (!(await saveReport(report, now))) return Response.json({ error: "limit" }, { status: 429 });
    return Response.json({ ok: true });
  });
}
