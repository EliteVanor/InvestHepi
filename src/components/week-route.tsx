/** V_49: what `/week` (the last finished week) and `/week/<date>` (any week we can know) share. */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ReadIn } from "./page-langs";
import { WeekPage } from "./week-page";
import { dayIn } from "@/lib/dates";
import type { LangCode } from "@/lib/languages";
import { addDays } from "@/lib/markets";
import { pageLang } from "@/lib/page-lang";
import { pageMeta } from "@/lib/page-meta";
import { publicReading } from "@/lib/stories/page";
import { mondayOf, WEEKS_BACK } from "@/lib/week/math";
import { weekImage, weekPath } from "@/lib/week/path";
import { weekData, weekOr } from "@/lib/week/read";
import { weekFormat, weekTitle } from "@/lib/week/view";
import { WEEK_WORDS } from "@/lib/week/words";

export type WeekSearch = Promise<{ lang?: string | string[]; hl?: string | string[] }>;

const open = cache(async (asked: string | undefined, search: WeekSearch): Promise<{ monday: string; lang: LangCode }> => {
  const monday = weekOr(asked);
  if (!monday || !publicReading()) notFound();
  return { monday, lang: pageLang(await search, (await headers()).get("accept-language")) };
});

export async function weekMeta(asked: string | undefined, search: WeekSearch): Promise<Metadata> {
  const { monday, lang } = await open(asked, search);
  const range = weekFormat(lang).range(monday, addDays(monday, 6));
  return pageMeta({ lang, at: (l) => weekPath(l, asked && monday), title: weekTitle(monday, lang), description: WEEK_WORDS[lang].meta.replace("{d}", range), image: `${weekImage(lang, monday)}&wide=1` });
}

export async function WeekRoute({ asked, search }: { asked?: string; search: WeekSearch }) {
  const { monday, lang } = await open(asked, search);
  return <WeekPage d={await weekData(monday, lang)} lang={lang} oldest={addDays(mondayOf(dayIn("UTC")), -7 * WEEKS_BACK)} other={<ReadIn lang={lang} />} />;
}
