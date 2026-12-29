import { role } from "@/lib/auth";
import { loadPredictionInputs, loadPredictions } from "@/lib/predictions";
import { multiUser } from "@/lib/mode";
import { sameOrJson, sharedReply } from "@/lib/same-reply";
import { SECTION_IDS, type SectionId } from "@/lib/types";
import { readsRefused } from "@/lib/store";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";

/**
 * GET /api/predictions?section=vn&lang=vi → the section's latest predictions: per market, the latest
 * daily run (before market or mid-day) and the latest weekly run, translated when a translation of
 * that version is cached (otherwise English; the page then asks /api/translate?kind=predictions).
 */
export async function GET(req: Request) {
  return gate(req, {}, async (user) => {
    const p = new URL(req.url).searchParams;
    const section = (p.get("section") ?? "interests") as SectionId;
    if (!SECTION_IDS.includes(section)) return Response.json({ error: "bad section" }, { status: 400 });
    if (section === "interests" && multiUser() && !user) return sameOrJson(req, p.get("inputs") ? { inputs: {} } : { sets: [] });
    // ?inputs=1: the market data each run was given (prices, macro, technicals, calendar), for audits.
    // Where one owner has a password, they hold the owner's weights too: not for a guest (V_62).
    if (p.get("inputs") && role(req) === "viewer") return Response.json({ error: "owner only" }, { status: 403 });
    if (p.get("inputs")) return Response.json({ inputs: await loadPredictionInputs(section) });
    const lang = p.get("lang") ?? undefined;
    // Without `lang` the answer follows the reader's own setting, so it is theirs alone.
    const sets = await loadPredictions(section, lang);
    const down = !sets.length && readsRefused();
    return sharedReply(req, section, { sets, ...(down ? { down } : {}) }, !down && !!lang && sets.every((s) => (s.language ?? "en") === lang));
  });
}
