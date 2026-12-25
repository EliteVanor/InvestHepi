/** V_44: what the search looks through that is written in the app: the glossary, the help pages and the calendar, one folded copy per language. Server only. */
import { calTitle } from "@/components/calendar-labels";
import { dayIn } from "../dates";
import { HOW } from "../how/words";
import { guideIn } from "../guide/all";
import { LESSONS } from "../guide/types";
import { makeT, type MsgKey } from "../i18n";
import { INSTALL } from "../install-words";
import type { LangCode } from "../languages";
import { LONG_WORDS } from "../long/words";
import { addDays } from "../markets";
import { plannedBetween } from "../planned";
import { RELEASE_IDS, RELEASES } from "../releases";
import { LINK_SECTIONS } from "../stories/link";
import { PAGE_WORDS } from "../stories/page-words";
import { termsIn } from "../terms/all";
import { TERM_IDS, termMeta, type TermId } from "../terms/ids";
import { LEARN } from "../terms/words";
import { TERM_OF } from "../today/view";
import { TODAY_WORDS, type AboutId } from "../today/words";
import type { CalendarEvent } from "../types";
import { WEEK_WORDS } from "../week/words";
import { foldText, namesOf } from "./text";

export interface Entry {
  id: string;
  title: string;
  sub?: string;
  href: string;
  names: string[];
  /** The page's own text, for a question that names none of the titles. */
  text?: string;
  date?: string;
}

const all = (x: unknown): string[] => (typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(all) : x && typeof x === "object" ? Object.values(x).flatMap(all) : []);
/** The words of a term: its name, how the news writes it, and what other addresses call it; in English and Vietnamese too, which many readers mix in. */
const termNames = (id: TermId, lang: string) => {
  const own = termsIn(lang).terms[id];
  const en = termsIn("en").terms[id];
  return namesOf(own.name, ...own.forms, ...(own.loose ?? []), en.name, ...en.forms, id.replace(/-/g, " "), ...(termMeta(id).slugs ?? []).map((s) => s.replace(/-/g, " ")));
};

const words = new Map<string, Entry[]>();
export function wordEntries(lang: LangCode): Entry[] {
  let had = words.get(lang);
  if (!had) words.set(lang, (had = TERM_IDS.map((id) => ({ id, title: termsIn(lang).terms[id].name, sub: termsIn(lang).terms[id].plain, href: `/learn/${id}?lang=${lang}`, names: termNames(id, lang) }))));
  return had;
}

const pages = new Map<string, Entry[]>();
/** `open`: the pages that exist only where reading needs no password. */
export function pageEntries(lang: LangCode, open: boolean): Entry[] {
  const key = `${lang}${open}`;
  let had = pages.get(key);
  if (had) return had;
  const t = makeT(lang);
  const g = guideIn(lang);
  const at = (path: string) => `${path}?lang=${lang}`;
  const page = (id: string, title: string, sub: string | undefined, href: string, text: unknown, more: string[] = []): Entry => ({ id, title, sub, href, names: namesOf(title, id, ...more), text: foldText(all([title, sub, text]).join(" ")) });
  const { lessons, ...start } = g.start;
  had = [
    page("start", g.start.title, g.start.intro, at("/start"), start),
    ...LESSONS.map((l, i) => page(`lesson-${i + 1}`, lessons[l].title, g.start.title, `${at("/start")}#lesson-${i + 1}`, [lessons[l].text, lessons[l].pic, lessons[l].why])),
    page("safe", g.safe.title, g.safe.intro, at("/safe"), g.safe, ["scam", "lừa đảo"]),
    page("how", HOW[lang].title, HOW[lang].intro, at("/how"), HOW[lang], ["ai"]),
    page("learn", LEARN[lang].title, LEARN[lang].intro, at("/learn"), [], ["glossary"]),
    page("install", INSTALL[lang].title, INSTALL[lang].intro, at("/install"), INSTALL[lang], ["app"]),
    page("about", t("foot.about"), undefined, lang === "vi" ? "/about?lang=vi" : "/about", []),
    page("privacy", t("foot.privacy"), undefined, "/privacy", []),
    page("terms", t("foot.terms"), undefined, "/terms", []),
    ...(open
      ? [
          page("corrections", HOW[lang].fixes, HOW[lang].fixesIntro, at("/corrections"), []),
          page("outlets", HOW[lang].outlets, undefined, at("/outlets"), []),
          page("today", TODAY_WORDS[lang].title, TODAY_WORDS[lang].intro, at("/today"), TODAY_WORDS[lang].about),
          page("week", WEEK_WORDS[lang].title, WEEK_WORDS[lang].intro, at("/week"), [], [WEEK_WORDS[lang].newest]),
          page("long", LONG_WORDS[lang].title, LONG_WORDS[lang].intro, at("/long"), LONG_WORDS[lang]),
          ...LINK_SECTIONS.map((s) => page(`day-${s}`, `${PAGE_WORDS[lang].day}: ${t(`sec.${s}` as MsgKey)}`, undefined, at(`/day/${s}`), [], [t(`sec.${s}` as MsgKey)])),
        ]
      : []),
  ];
  pages.set(key, had);
  return had;
}

const BACK = 14;
const AHEAD = 120;
/** What an event is about, by its English title. */
export function aboutEvent(e: CalendarEvent): AboutId | null {
  const id = RELEASE_IDS.find((r) => e.title.startsWith(RELEASES[r].title));
  if (id) return id === "cpi" || id === "jobs" || id === "gdp" || id === "pce" || id === "ppi" || id === "jolts" ? id : "bank";
  return e.title === "VN30 futures expiry" ? "vn30f" : e.title.startsWith("FTSE index step") ? "ftse" : null;
}
const dates = new Map<string, { day: string; list: Entry[] }>();
export function dateEntries(lang: LangCode, now: Date): Entry[] {
  const day = dayIn("UTC", now);
  const had = dates.get(lang);
  if (had?.day === day) return had.list;
  const t = makeT(lang);
  const list = plannedBetween(addDays(day, -BACK), addDays(day, AHEAD)).map((e): Entry => {
    const about = aboutEvent(e);
    const title = calTitle(t, e);
    return { id: `${e.date}-${e.title}`, title, date: e.date, href: `/day/${e.date}?lang=${lang}`, names: [...namesOf(title, e.title), ...(about ? termNames(TERM_OF[about], lang) : []), ...(e.title.startsWith(RELEASES.fed.title) ? termNames("federal-reserve", lang) : [])], text: about ? foldText(TODAY_WORDS[lang].about[about]) : undefined };
  });
  dates.set(lang, { day, list });
  return list;
}
