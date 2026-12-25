import { role } from "@/lib/auth";
import { isLang } from "@/lib/languages";
import { multiUser } from "@/lib/mode";
import { addCorrections } from "@/lib/stories/corrections";
import { FIX_TEXT_MAX, FIX_TEXT_MIN } from "@/lib/stories/fix-size";
import { linkSection, STORY_ID_RE } from "@/lib/stories/link";
import { resetStoryPages } from "@/lib/stories/page";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";

const clean = (v: unknown, most: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, most) : "");

/**
 * POST /api/corrections {section, storyId, title, titleLang?, text, lang} → { ok: true }. The owner only (V_48): from a reader's report in Status to a
 * correction that stands on the card and on `/corrections`. The card and its translations stay as they were written.
 */
export async function POST(req: Request) {
  return gate(req, { user: true, saves: true }, async (user) => {
    if (!(multiUser() ? user?.admin : role(req) === "owner")) return Response.json({ error: "owner only" }, { status: 403 });
    const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const section = linkSection(clean(b?.section, 16));
    const id = clean(b?.storyId, 64);
    const title = clean(b?.title, 160);
    const text = clean(b?.text, FIX_TEXT_MAX);
    const lang = clean(b?.lang, 8);
    const own = clean(b?.titleLang, 8);
    if (!section || !STORY_ID_RE.test(id) || !title || text.length < FIX_TEXT_MIN || !isLang(lang)) return Response.json({ error: "bad request" }, { status: 400 });
    const now = new Date();
    await addCorrections([{ at: now.toISOString(), by: "person", section, id, title, text, lang, ...(isLang(own) && own !== lang ? { titleLang: own } : {}) }], now);
    resetStoryPages();
    return Response.json({ ok: true });
  });
}
