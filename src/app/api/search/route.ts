/**
 * V_44: the one search (lib/find/). A POST, although it changes nothing: what somebody types belongs in no address, because
 * addresses end up in the logs of whoever carries them. `only: "company"` gives the companies alone, for the holdings form.
 */
import { authorized, unauthorized } from "@/lib/auth";
import { find } from "@/lib/find/find";
import { MOST_TYPED, SPANS, type Span } from "@/lib/find/types";
import { isLang } from "@/lib/languages";
import { priceLimited } from "@/lib/ratelimit";
import { searchTickers } from "@/lib/search";
import { linkSection } from "@/lib/stories/link";
import { withMemo } from "@/lib/store";
import { isZone } from "@/lib/zones";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const NO_STORE = { headers: { "Cache-Control": "private, no-store" } };
const MOST_BYTES = 2000;

export async function POST(req: Request) {
  if (!authorized(req)) return unauthorized();
  const limited = priceLimited(req, "find"); // a new word asks two or three sources
  if (limited) return limited;
  const raw = await req.text().catch(() => "");
  let b: Record<string, unknown> | null = null;
  try {
    b = raw.length <= MOST_BYTES ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {}
  if (!b || typeof b !== "object" || typeof b.q !== "string") return Response.json({ error: "bad request" }, { status: 400 });
  const q = b.q.slice(0, MOST_TYPED);
  const lang = isLang(b.lang) ? b.lang : "en";
  if (b.only === "company") return Response.json({ hits: await searchTickers(q, { lang }) }, NO_STORE);
  const days = SPANS.find((n) => n === b.days) as Span | undefined;
  const section = linkSection(b.section);
  const tz = isZone(b.tz) && b.tz !== "auto" ? b.tz : undefined;
  return Response.json(await withMemo(() => find({ q, lang, ...(tz ? { tz } : {}), ...(section ? { section } : {}), ...(days ? { days } : {}) })), NO_STORE);
}
