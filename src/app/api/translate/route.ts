import { role } from "@/lib/auth";
import { isLang } from "@/lib/languages";
import { translateLatest } from "@/lib/briefings";
import { translatePredictions } from "@/lib/predictions";
import { withCeiling } from "@/lib/context";
import { userAiBusy } from "@/lib/llm/models";
import { hit, ipHit, limits } from "@/lib/ratelimit";
import { sectionNow } from "@/lib/spare";
import { spareIn } from "@/lib/spare-write";
import { SECTION_IDS, type SectionId } from "@/lib/types";
import { withoutHoldings } from "@/lib/viewer";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/translate?section=world&lang=vi → the latest briefing in that language. Cached per
 * briefing version for every reader, so only the first reader of a new briefing triggers an AI call
 * (counted against a daily cap per account; signed-out visitors share one cap).
 */
export async function POST(req: Request) {
  return gate(req, {}, async (user) => {
    const p = new URL(req.url).searchParams;
    const section = p.get("section") as SectionId;
    const lang = p.get("lang") ?? "";
    if (!SECTION_IDS.includes(section) || !isLang(lang)) return Response.json({ error: "bad request" }, { status: 400 });
    const cap = Number(process.env.TRANSLATE_DAILY_LIMIT) || 80;
    // Starting a translation costs AI tokens (a cached copy is free and never asks). Signed-in readers
    // have their own daily cap. A signed-out visitor is limited per address first (so one address can't
    // use up everyone's share), then by the shared cap, and not at all once the AI is past its daily
    // ceiling for visitors.
    const mayTranslate = async () => {
      if (user) return (await hit("translate", cap)).ok;
      if (await userAiBusy("translate")) return false;
      if (!(await ipHit("translate", req, limits.translateIp(), 86400)).ok) return false;
      return (await hit("translate", cap)).ok;
    };
    // A signed-out visitor's translation also skips any model past the ceiling (available() in models.ts).
    const run = <T,>(fn: () => Promise<T>) => (user ? fn() : withCeiling(fn));
    try {
      // ?kind=predictions → the section's prediction notes (all its markets in one go).
      if (p.get("kind") === "predictions") {
        const sets = await run(() => translatePredictions(section, lang, mayTranslate));
        return Response.json({ sets, translated: sets.every((s) => s.language === lang) });
      }
      const variant = p.get("variant") === "rules" ? "rules" : undefined;
      // V_50: readers may be looking at a briefing kept outside the database.
      if (!variant && section !== "interests" && (await sectionNow(section))?.noMemory) {
        const spare = await run(() => spareIn(section, lang, mayTranslate));
        return Response.json({ digest: spare, translated: spare?.language === lang });
      }
      const whole = await run(() => translateLatest(section, lang, mayTranslate, variant));
      const digest = whole && role(req) === "viewer" ? await withoutHoldings(whole) : whole;
      return Response.json({ digest, translated: digest?.language === lang });
    } catch (e) {
      console.error("translate failed:", e);
      return Response.json({ error: "Translation unavailable, try again later" }, { status: 502 });
    }
  });
}
