import { after } from "next/server";
import { role } from "@/lib/auth";
import { BENCHMARKS } from "@/lib/config";
import { aiFailedSince, isStaleBriefing, loadDigest } from "@/lib/briefings";
import { loadInterests } from "@/lib/interests";
import { rulesVariant } from "@/lib/pipeline";
import { hit, limits } from "@/lib/ratelimit";
import { spareAllowed, spareBriefing } from "@/lib/spare";
import { writeSpare } from "@/lib/spare-write";
import { storeDown, storeKind } from "@/lib/store";
import { multiUser } from "@/lib/mode";
import { sameOrJson, sharedReply } from "@/lib/same-reply";
import { SECTION_IDS, type SectionId } from "@/lib/types";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";
// The reply takes a second or two. The rest is for a briefing written after it, while the database is away (lib/spare.ts).
export const maxDuration = 300;

export async function GET(req: Request) {
  return gate(req, {}, async (user) => {
    const params = new URL(req.url).searchParams;
    const section = (params.get("section") ?? "interests") as SectionId;
    const at = params.get("at")?.replace(/[^0-9]/g, "") || undefined;
    if (!SECTION_IDS.includes(section)) return Response.json({ error: "bad section" }, { status: 400 });
    // They have no My Interests: on Dec 24 the copy built for them, which no page showed, took 8 seconds.
    if (section === "interests" && multiUser() && !user) return sameOrJson(req, { digest: null, store: storeKind, aiFailedAt: null });
    // Signed-out visitors pick their language with ?lang= (signed-in users use their setting).
    const lang = params.get("lang") ?? undefined;
    if (params.get("variant") === "rules") {
      // Rule-based copy (no AI): shared by everyone for 15 minutes; a fresh build counts against a
      // generous per-user daily cap (signed-out visitors share one).
      const rules = await rulesVariant(section, lang, async () => (await hit("rules", limits.rules())).ok);
      return Response.json({ digest: rules, store: storeKind });
    }
    let digest = await loadDigest(section, at, lang);
    // Nothing stored can be read (Redis refuses: free limit used up, an outage), or a shared section's briefing is
    // over a day old: readers get the rule-based copy built from live headlines and prices. No AI, and rebuilt at
    // most every 15 minutes per instance, so it needs no daily cap (the cap ran out within a day of an outage).
    const down = !!storeDown();
    const stale = !!digest && isStaleBriefing(digest);
    // V_50: a briefing kept outside the database. The next one is written after this reply, only while the database refuses.
    if (!at && (stale || !digest) && section !== "interests" && spareAllowed()) {
      try {
        if (down) after(() => writeSpare(section).then(() => {}));
      } catch (e) {
        console.error("no briefing after this reply:", (e as Error).message.slice(0, 120)); // the reply matters more
      }
      const spare = await spareBriefing(section, Date.now(), lang);
      if (spare) return sharedReply(req, section, { digest: spare, store: storeKind, aiFailedAt: null, ...(down ? { storeDown: true } : {}) }, spare.language === lang);
    }
    if (!at && (stale || (!digest && down))) {
      const live = await rulesVariant(section, lang).catch(() => null);
      // No headlines either: an old briefing is still better than an empty page.
      if (live?.news.length || !digest) {
        // The same for every reader of a shared section, so where reading is open the CDN answers most of them while
        // this lasts (V_35: the first reader on a new instance waited 6.7 s for it on Dec 22).
        return sharedReply(req, section, { digest: live, store: storeKind, aiFailedAt: null, paused: true, ...(down ? { storeDown: true } : {}) }, !!live?.news.length && !!lang);
      }
    }
    if (digest && role(req) === "viewer") {
      // Single-user guest password: hide tickers that are only there because the owner holds them.
      const interests = await loadInterests();
      const allowed = new Set([...BENCHMARKS, ...interests.flatMap((i) => i.tickers)]);
      digest.quotes = digest.quotes.filter((q) => allowed.has(q.symbol));
      if (digest.technicals) digest.technicals = Object.fromEntries(Object.entries(digest.technicals).filter(([s]) => allowed.has(s)));
    }
    // The last run couldn't use AI: readers keep this briefing and may switch to the rule-based copy.
    const aiFailedAt = at ? null : await aiFailedSince(section, digest).catch(() => null);
    // An old one (`at`) or one in the reader's own setting is theirs alone. One that waits for its translation is about to
    // change: kept at the CDN, it would come back in English for minutes after the translation is there.
    return sharedReply(req, section, { digest, store: storeKind, aiFailedAt }, !!digest && !at && digest.language === lang);
  });
}
