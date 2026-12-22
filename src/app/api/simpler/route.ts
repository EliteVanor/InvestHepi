import { withCeiling } from "@/lib/context";
import { isLang } from "@/lib/languages";
import { userAiBusy } from "@/lib/llm/models";
import { ipHit, limits, memHit } from "@/lib/ratelimit";
import { linkSection, STORY_ID_RE } from "@/lib/stories/link";
import { simplerCard } from "@/lib/stories/simpler";
import type { SectionId } from "@/lib/types";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STATUS = { gone: 404, down: 503, limit: 429, failed: 502 } as const;

/**
 * POST /api/simpler?section=world&id=<story>&lang=vi → { what, why }: a World, US or Vietnam card in simpler words
 * (stories/simpler.ts). A stored text costs one read; the first press per card and language starts one AI call,
 * limited per address and app-wide a day. Errors: gone, down, limit, failed.
 */
export async function POST(req: Request) {
  return gate(req, {}, async (user) => {
    const p = new URL(req.url).searchParams;
    const section = linkSection(p.get("section") as SectionId);
    const id = p.get("id") ?? "";
    const lang = p.get("lang") ?? "";
    if (!section || !STORY_ID_RE.test(id) || !isLang(lang)) return Response.json({ error: "bad request" }, { status: 400 });
    const slow = memHit("simpler", req, 30, 60);
    if (!slow.ok) return Response.json({ error: "limit" }, { status: 429, headers: { "Retry-After": String(slow.retryAfterSec) } });
    const mayStart = async () => (user || !(await userAiBusy("translate"))) && (await ipHit("simpler", req, limits.simplerIp(), 86400)).ok;
    const run = () => simplerCard(section, id, lang, mayStart);
    const r = await (user ? run() : withCeiling(run));
    return r.kind === "ok" ? Response.json(r.text) : Response.json({ error: r.kind }, { status: STATUS[r.kind] });
  });
}
