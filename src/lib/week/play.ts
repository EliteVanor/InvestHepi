/** V_49: the week as a list to listen to. Our model's calls are never read out (the rule of V_37). Pure. */
import { makeT, type MsgKey } from "../i18n";
import type { LangCode } from "../languages";
import { DAY_WORDS } from "../old-day/words";
import type { PlayItem } from "../play-queue";
import { calTitle } from "@/components/calendar-labels";
import type { WeekData } from "./read";
import { weekFormat, weekMoves, weekShort, weekTitle } from "./view";
import { WEEK_WORDS } from "./words";

export function weekPlay(d: WeekData, lang: LangCode): PlayItem[] {
  const t = makeT(lang);
  const w = WEEK_WORDS[lang];
  const f = weekFormat(lang);
  const own = (text: string) => ({ text, lang });
  const items: PlayItem[] = [
    { id: "wk-short", title: w.short, say: [own([weekTitle(d.monday, lang), ...weekShort(d, lang)].join("\n")), ...d.lines.flatMap((s) => [own(t(`sec.${s.section}` as MsgKey)), { text: s.lines.join("\n"), lang: s.lang }])] },
    { id: "wk-numbers", title: w.numbers, say: [own([w.numbers, ...weekMoves(d, lang)].join("\n"))] },
    { id: "wk-stories", title: w.stories, say: d.stories.flatMap((s) => [own(t(`sec.${s.section}` as MsgKey)), ...s.list.map((x) => ({ text: `${x.title}\n${x.line}`, lang: x.lang }))]) },
    { id: "wk-ahead", title: DAY_WORDS[lang].planned, say: [own([DAY_WORDS[lang].planned, ...(d.ahead.days.flatMap((x) => x.events.map((e) => `${f.day(x.date)}: ${calTitle(t, e)}`))), w.end].join("\n"))] },
  ];
  return items.filter((i) => i.say.length);
}
