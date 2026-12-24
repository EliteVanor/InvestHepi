import { FOLLOW_MAX, type FollowNews, LAST_STEPS } from "@/lib/follows";
import { isLang } from "@/lib/languages";
import { sameOrJson } from "@/lib/same-reply";
import { storeDown } from "@/lib/store";
import { linkSection, STORY_ID_RE } from "@/lib/stories/link";
import { publicReading, threadSteps } from "@/lib/stories/page";
import { gate } from "@/lib/users";

export const dynamic = "force-dynamic";

/**
 * GET /api/follows?ids=world:<id>,us:<id>&lang= → the newest steps of these stories. The ids stand in the address of a public story
 * anyway, and nothing here says who asks: which stories somebody follows is not stored by this call. Cost: one read a section in
 * 5 minutes, whoever asks (stories/page.ts). `down`: the store refuses, so the page looks among the stories on its screen.
 */
export async function GET(req: Request) {
  return gate(req, {}, async () => {
    const q = new URL(req.url).searchParams;
    const l = q.get("lang");
    const lang = l && isLang(l) ? l : "en";
    const asked = [...new Set((q.get("ids") ?? "").split(","))].slice(0, FOLLOW_MAX).flatMap((x) => {
      const [s, id, more] = x.split(":");
      const section = linkSection(s);
      return section && more === undefined && id && STORY_ID_RE.test(id) ? [{ key: x, section, id }] : [];
    });
    if (!asked.length) return Response.json({ error: "bad ids" }, { status: 400 });
    const list = await Promise.all(asked.map(async (a): Promise<FollowNews> => ({ key: a.key, steps: ((await threadSteps(a.section, a.id, lang, LAST_STEPS)) ?? []).map(({ id, at, title, line, lang: written, href }) => ({ id, at, title, line, lang: written, href })) })));
    return sameOrJson(req, { list, ...(storeDown() && list.some((x) => !x.steps.length) ? { down: true } : {}) }, publicReading() && !storeDown() ? { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } : {});
  });
}
