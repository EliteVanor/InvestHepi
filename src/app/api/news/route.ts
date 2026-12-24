import { background } from "@/lib/background";
import { withCeiling } from "@/lib/context";
import { localizeHeadlines } from "@/lib/headline-translate";
import { isLang } from "@/lib/languages";
import { userAiBusy } from "@/lib/llm/models";
import { ipHit, limits } from "@/lib/ratelimit";
import { liveWhileStoreDown, loadHeadlines, noteReading, refreshSetIfStale, setStale } from "@/lib/headlines";
import { currentInterestSet } from "@/lib/interests";
import { multiUser } from "@/lib/mode";
import { sameOrJson, sharedReply } from "@/lib/same-reply";
import { storeDown } from "@/lib/store";
import { withFirms } from "@/lib/stock/firms";
import { SECTION_IDS, type SectionId } from "@/lib/types";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/news?section=world → the live headline list (shared sections refresh every 15 min).
 * For My Interests, asking marks the reader's set as being read (the tick keeps it fresh every 30 min
 * while it is), and a list that's gone stale (a user signing in or coming back) is refreshed in the
 * background right away; `refreshing: true` tells the page to ask again shortly.
 * `&ids=1`: only the ids, for the dot of a tab that is not open (V_46: the addresses of 60 headlines weigh more than a briefing).
 * `&lang=xx` returns titles translated into that language (`titleOrig` = as published).
 */
export async function GET(req: Request) {
  return gate(req, {}, async (user) => {
    const section = (new URL(req.url).searchParams.get("section") ?? "interests") as SectionId;
    if (!SECTION_IDS.includes(section)) return Response.json({ error: "bad section" }, { status: 400 });
    // Signed-out visitors have no My Interests: nothing is read or fetched for them.
    if (section === "interests" && multiUser() && !user) return sameOrJson(req, { at: null, items: [], ids: [] });
    let refreshing = false;
    let translating = false;
    let hash: string | undefined;
    if (section === "interests") {
      const set = await currentInterestSet();
      hash = set.hash;
      const now = new Date();
      await noteReading(set.hash, set.interests, now);
      if (await setStale(set.hash, now)) {
        refreshing = true;
        await background(() => refreshSetIfStale(set.hash, set.interests, now));
      }
    }
    // Redis refusing: a shared section's list is fetched live (no AI) and kept in this instance's memory.
    const n = await liveWhileStoreDown(section, await loadHeadlines(section, hash));
    let items = n?.items ?? [];
    const url = new URL(req.url).searchParams;
    if (url.get("ids")) return sharedReply(req, section, { at: n?.at ?? null, ids: items.map((i) => i.id) }, items.length > 0);
    // ?lang=xx → titles in that language (cached per headline; a failure leaves them as published).
    const lang = url.get("lang");
    if (lang && isLang(lang) && items.length) {
      // A signed-out visitor starts a batch only per address (daily) and while the AI is under its visitor ceiling.
      const mayStart = async () => (user ? true : !(await userAiBusy("translate")) && (await ipHit("headlines", req, limits.headlineIp(), 86400)).ok);
      // Titles without a kept translation are translated after the reply (the page asks again shortly).
      const later = (job: () => Promise<unknown>) => background(() => (user ? job() : withCeiling(job)));
      const r = await localizeHeadlines(items, lang, mayStart, later);
      items = r.items;
      // While the store refuses, no AI runs (models.ts), so there is nothing to ask again for.
      translating = r.pending && !storeDown();
    }
    return sharedReply(req, section, { at: n?.at ?? null, items: withFirms(items), ...(refreshing ? { refreshing } : {}), ...(translating ? { translating } : {}) }, items.length > 0 && !translating && !!lang);
  });
}
