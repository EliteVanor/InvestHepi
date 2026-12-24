/**
 * V_46: an answer that has not changed is not sent again. The browser keeps the last one and asks "still this one?" by itself
 * (`no-cache` means: keep it, but ask first), and gets 304 without a body. A headline list is asked for every five minutes and
 * changes every fifteen. The reader's rights are checked before this, on every request, so a kept copy opens nothing.
 */
import { createHash } from "node:crypto";
import { publicReading } from "./stories/page";
import type { SectionId } from "./types";

export function sameOrJson(req: Request, body: unknown, headers: Record<string, string> = {}): Response {
  const text = JSON.stringify(body);
  const tag = `W/"${createHash("sha1").update(text).digest("base64url").slice(0, 22)}"`;
  const h = { "Cache-Control": "private, no-cache", ...headers, ETag: tag };
  // A proxy that compresses may mark the tag as weak or drop the mark: only what is between the quotes counts.
  const bare = (t: string) => t.trim().replace(/^W\//, "");
  // A reply that the CDN keeps for everybody must be a whole one: a 304 for one reader's question would not fill it.
  const forAll = h["Cache-Control"].startsWith("public");
  if (!forAll && req.headers.get("if-none-match")?.split(",").some((t) => bare(t) === bare(tag))) return new Response(null, { status: 304, headers: h });
  return new Response(text, { headers: { ...h, "Content-Type": "application/json" } });
}

/**
 * What every reader of a section gets alike (its briefing, headlines and calls in one language) is answered by the CDN where
 * reading is open: a minute as it is, and up to five more while the CDN fetches the next one behind the reader's back. Ten readers cost
 * the database and the functions what one costs. Not for My Interests, a reply that is about to change (`settled: false`),
 * or somebody who just pressed Refresh (`fresh` in the address).
 */
export function sharedReply(req: Request, section: SectionId, body: unknown, settled = true): Response {
  const q = new URL(req.url).searchParams;
  const open = settled && section !== "interests" && publicReading() && !q.has("fresh");
  return sameOrJson(req, body, open ? { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } : {});
}
