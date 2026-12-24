/**
 * V_45: GET /api/tell?section=world&id=<story>&lang=vi → one story told for a friend, my parents and a class, as plain text,
 * with the words of the sheet that shows them. Made by code from what the page has (lib/tell/): never a model call.
 */
import { authorized, unauthorized } from "@/lib/auth";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { linkSection, STORY_ID_RE, storyPath } from "@/lib/stories/link";
import { publicReading } from "@/lib/stories/page";
import { tell, TELL_TO, tellText } from "@/lib/tell/make";
import { tellPath } from "@/lib/tell/path";
import { readTell } from "@/lib/tell/read";
import type { TellAnswer } from "@/lib/tell/types";
import { tellWords } from "@/lib/tell/words";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const q = new URL(req.url).searchParams;
  const section = linkSection(q.get("section"));
  const id = q.get("id") ?? "";
  if (!section || !STORY_ID_RE.test(id)) return Response.json({ error: "bad request" }, { status: 400 });
  const lang = (isLang(q.get("lang")) ? q.get("lang") : "en") as LangCode;
  const t = makeT(lang);
  const r = await readTell(section, id, t, lang);
  if (r.kind !== "ok") return Response.json({ error: r.kind }, { status: r.kind === "gone" ? 404 : 503, headers: { "Cache-Control": "no-store" } });
  const told = tell(r.story, t, lang);
  // A story without its own page (headlines only) is another one tomorrow: its links lead to the day's page.
  const day = `/day/${section}`;
  const answer: TellAnswer = {
    title: told.title,
    written: told.written,
    text: Object.fromEntries(TELL_TO.map((to) => [to, tellText(told, to, t, lang)])) as TellAnswer["text"],
    send: r.page ? { friend: storyPath(section, id), parents: tellPath(section, id, "parents"), class: tellPath(section, id, "class") } : { friend: day, parents: day, class: day },
    open: { parents: tellPath(section, id, "parents"), class: tellPath(section, id, "class") },
    words: tellWords(lang),
  };
  // The same for everyone where reading is open.
  return Response.json(answer, { headers: { "Cache-Control": publicReading() ? "public, max-age=60, s-maxage=300, stale-while-revalidate=600" : "private, no-store" } });
}
