import { gate } from "@/lib/users";
import { cleanFollows, isFollows } from "@/lib/follows";
import { isLang } from "@/lib/languages";
import { isHomeChoice } from "@/lib/home-id";
import { isReading } from "@/lib/reading";
import { isZone } from "@/lib/zones";
import type { Settings } from "@/lib/types";
import { loadSettings, saveSettings } from "@/lib/interests";
import { syncMailSub } from "@/lib/morning-mail";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return gate(req, { own: true }, async () => {
    return Response.json(await loadSettings());
  });
}

export async function PUT(req: Request) {
  return gate(req, { user: true, saves: true }, async () => {

    const body = (await req.json().catch(() => null)) as { briefingLanguage?: unknown; timeZone?: unknown; deviceZone?: unknown; reading?: unknown; home?: unknown; follows?: unknown } | null;
    if (!body || (body.briefingLanguage === undefined && body.timeZone === undefined && body.deviceZone === undefined && body.reading === undefined && body.home === undefined && body.follows === undefined)) return Response.json({ error: "nothing to save" }, { status: 400 });
    if (body.briefingLanguage !== undefined && !isLang(body.briefingLanguage)) return Response.json({ error: "invalid briefingLanguage" }, { status: 400 });
    if (body.timeZone !== undefined && !isZone(body.timeZone)) return Response.json({ error: "invalid timeZone" }, { status: 400 });
    if (body.deviceZone !== undefined && (!isZone(body.deviceZone) || body.deviceZone === "auto")) return Response.json({ error: "invalid deviceZone" }, { status: 400 });
    if (body.reading !== undefined && !isReading(body.reading)) return Response.json({ error: "invalid reading" }, { status: 400 });
    if (body.home !== undefined && !isHomeChoice(body.home)) return Response.json({ error: "invalid home" }, { status: 400 });
    if (body.follows !== undefined && !isFollows(body.follows)) return Response.json({ error: "invalid follows" }, { status: 400 });
    const cur = await loadSettings();
    // Only what the body names changes.
    const next: Settings = { ...cur };
    for (const k of ["briefingLanguage", "timeZone", "deviceZone", "reading", "home"] as const) if (body[k] !== undefined) Object.assign(next, { [k]: body[k] });
    if (isFollows(body.follows)) next.follows = cleanFollows(body.follows);
    await saveSettings(next);
    // The 07:00 emails follow the reader's zone and language.
    if (["briefingLanguage", "timeZone", "deviceZone"].some((k) => k in body)) await syncMailSub();
    return Response.json(next);
  });
}
