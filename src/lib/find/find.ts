/**
 * V_44: one box for a company, a word, a day, a date, a help page, a story or a headline. Server only.
 *
 * What is typed is compared here and forgotten: it is never stored, logged or given to an AI. Only a company's name goes on to the
 * stock searches of Yahoo and Nasdaq (`searchTickers`), without who asked; a day or a whole sentence does not. At most one database command (corpus.ts).
 */
import { symName } from "@/components/labels";
import { DAY_MS, dayIn } from "../dates";
import { makeT } from "../i18n";
import { langInfo, type LangCode } from "../languages";
import { safeHttpUrl } from "../safe-url";
import type { SearchHit } from "../search";
import { stockPath } from "../stock/path";
import { SYMBOL_LABELS } from "../symbols";
import { bigVnName } from "../vnlist";
import { appStoryPath, storyPath } from "../stories/link";
import { publicReading } from "../stories/page";
import { closestCompanies, findCompanies, type Scored } from "./companies";
import { corpus, linesIn, type Corpus, type Line, type OldStory } from "./corpus";
import { daysTyped } from "./days";
import { dateEntries, pageEntries, wordEntries, type Entry } from "./lists";
import { EXACT, farthest, foldText, hasWords, lettersOff, NAMED, OFF_BY_ONE, oneOff, scoreNames } from "./text";
import { KINDS, MOST_TYPED, type Ask, type Found, type Group, type Kind, type Row } from "./types";
import { dateFmt } from "../intl";

const MOST: Record<Kind, number> = { day: 2, word: 4, company: 8, page: 3, calendar: 4, story: 8, headline: 10 };
/** A story card can be opened by itself for three days; later its day page has it. */
const CARD_MS = 2.5 * DAY_MS;
/** More words than this are a sentence, not a company's name: it stays here. */
const NAME_WORDS = 4;

type Ranked<T> = { x: T; score: number };
const best = <T>(list: Ranked<T>[], most: number) => list.sort((a, b) => b.score - a.score).slice(0, most);

const rowOf = (e: Entry): Row => ({ id: e.id, title: e.title, href: e.href, ...(e.sub ? { sub: e.sub } : {}), ...(e.date ? { date: e.date } : {}) });
/** The everyday name: "Vàng" for a Vietnamese reader, "Vinamilk" where the exchange's list says "VINAMILK". */
const companyRow = (hit: SearchHit, lang: LangCode, pages: boolean): Row => {
  const name = SYMBOL_LABELS[hit.symbol] ? symName(makeT(lang), hit.symbol) : (hit.symbol.endsWith(".VN") && bigVnName(hit.symbol.slice(0, -3))) || hit.name;
  return { id: hit.symbol, title: name, sub: hit.sub && hit.sub !== name ? hit.sub : undefined, href: pages ? stockPath(hit.symbol, lang) : "/", hit: { ...hit, name } };
};

const entries = (list: Entry[], q: string): Ranked<Entry>[] =>
  list.flatMap((x) => {
    const score = scoreNames(x.names, q) || (x.text && q.length >= 3 && hasWords(x.text, q) ? 40 : 0);
    return score ? [{ x, score }] : [];
  });

export async function find(ask: Ask, now = new Date()): Promise<Found> {
  const lang = ask.lang as LangCode;
  const typed = ask.q.normalize("NFKC").replace(/\s+/g, " ").trim().slice(0, MOST_TYPED);
  const q = foldText(typed);
  const pages = publicReading();
  const c: Corpus = (await corpus(lang, now)) ?? { stories: [], lines: [], vn: [], stored: false };
  const justRead = corpusSeen.get(lang) !== c;
  corpusSeen.set(lang, c);
  const lines = await linesIn(lang, c, justRead, now.getTime());

  const words = wordEntries(lang);
  const helps = pageEntries(lang, pages);
  const dates = pages ? dateEntries(lang, now) : [];
  const today = dayIn(ask.tz ?? "UTC", now);
  const days = pages ? daysTyped(typed, lang, today) : [];

  const inWords = entries(words, q);
  const inPages = entries(helps, q);
  const inDates = entries(dates, q);
  const asName = q && !days.length && q.split(" ").length <= NAME_WORDS;
  const firms = asName ? await findCompanies(typed.slice(0, 40), q, lang, c.vn) : { rows: [], near: [], total: c.vn.length };
  const wordExact = inWords.some((r) => r.score >= 95);
  const companies = firms.rows.map((x): Ranked<Scored> => ({ x, score: x.byCode && wordExact ? Math.min(x.score, 70) : x.score }));

  // Nothing has this name: what is one wrong letter away.
  let near = false;
  const named = (list: Ranked<unknown>[]) => list.some((r) => r.score >= NAMED);
  if (q && !days.length && ![inWords, inPages, inDates, companies].some(named)) {
    const wordsNear = words.filter((w) => oneOff(w.names, q)).map((x) => ({ x, score: OFF_BY_ONE + 1 }));
    // The story texts and headlines still count: a name we have no page for can be all over the news.
    if ((wordsNear.length || firms.near.length) && !lines.some((l) => l.names.some((n) => hasWords(n, q))) && !c.stories.some((s) => hasWords(s.title, q))) {
      near = true;
      inWords.push(...wordsNear);
      companies.unshift(...firms.near.map((x) => ({ x, score: x.score })));
    }
  }

  // Stories and headlines: by their words, or because they are about the company that was named.
  const top = companies.length ? companies.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const about = top && (top.score >= 78 || near) ? top.x.hit : null;
  const instead = near ? foldText(about?.name ?? inWords[inWords.length - 1]?.x.title ?? "") : q;
  const since = ask.days ? now.getTime() - ask.days * DAY_MS : 0;
  const inStories = c.stories.flatMap((x): Ranked<OldStory>[] => {
    if ((ask.section && x.section !== ask.section) || Date.parse(x.story.at) < since || !instead) return [];
    const age = Math.min(14, (now.getTime() - Date.parse(x.story.at)) / DAY_MS);
    const score = hasWords(x.title, instead) ? (x.title.includes(instead) ? 68 : 62) : about && x.story.symbols.includes(about.symbol) ? 58 : hasWords(x.text, instead) ? 48 : 0;
    return score ? [{ x, score: score - age * 0.6 }] : [];
  });
  const inLines = lines.flatMap((x): Ranked<Line>[] => {
    if ((ask.section && x.section !== ask.section) || Date.parse(x.at) < since || !instead) return [];
    const hit = x.names.find((n) => hasWords(n, instead));
    return hit ? [{ x, score: (hit.includes(instead) ? 60 : 55) - Math.min(7, (now.getTime() - Date.parse(x.at)) / DAY_MS) * 0.6 }] : [];
  });

  // One title once: the sections write about the same event, and a story keeps its title for days. The best match (the newest) stays.
  const told = new Set<string>();
  const once = best(inStories, inStories.length).filter(({ x }) => !told.has(x.title) && told.add(x.title));
  const full = dateFmt(langInfo(lang).locale, { dateStyle: "full", timeZone: "UTC" });
  // The next dates first, then the last one that has been.
  const coming = best(inDates, inDates.length).sort((a, b) => Number(b.score >= NAMED) - Number(a.score >= NAMED) || Number(a.x.date! < today) - Number(b.x.date! < today) || (a.x.date! < today ? b.x.date!.localeCompare(a.x.date!) : a.x.date!.localeCompare(b.x.date!)));
  const ranked: Record<Kind, { rows: Row[]; score: number }> = {
    day: { score: EXACT + 10, rows: days.map((date) => ({ id: date, title: full.format(new Date(`${date}T12:00:00Z`)), date, href: `/day/${date}?lang=${lang}` })) },
    word: group(best(inWords, MOST.word), rowOf),
    company: group(best(companies, MOST.company), (x) => companyRow(x.hit, lang, pages)),
    page: group(best(inPages, MOST.page), rowOf),
    calendar: { score: Math.max(0, ...inDates.map((r) => r.score)), rows: coming.map((r) => rowOf(r.x)) },
    story: group(once.slice(0, MOST.story), (x) => storyRow(x, lang, pages, now)),
    headline: group(best(inLines, MOST.headline), (x) => lineRow(x, lang)),
  };
  const groups: Group[] = KINDS.map((kind) => ({ kind, rows: ranked[kind].rows.filter((r) => r.href).slice(0, MOST[kind]) }))
    .filter((g) => g.rows.length)
    // A name one letter off stands above the news about it: Enter opens the first row, and a reader who types "vinamik" wants Vinamilk (V_61).
    .sort((a, b) => (near ? Number(isName(b.kind)) - Number(isName(a.kind)) : 0) || ranked[b.kind].score - ranked[a.kind].score || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));

  return {
    groups,
    near,
    closest: groups.length || !q ? [] : closest(q, lang, c, pages),
    looked: { word: words.length, company: firms.total, page: helps.length, calendar: dates.length, story: c.stories.length, headline: c.lines.length },
    stored: c.stored,
  };
}
/** Which copy of the store's part a language's last search used: the search that brings a new one reads nothing else. */
const corpusSeen = new Map<string, Corpus>();

const isName = (kind: Kind) => kind === "company" || kind === "word";
const group = <T>(list: Ranked<T>[], row: (x: T) => Row) => ({ score: list[0]?.score ?? 0, rows: list.map((r) => row(r.x)) });

function storyRow({ section, date, story, lang: written }: OldStory, lang: string, pages: boolean, now: Date): Row {
  const card = !!story.what && now.getTime() - Date.parse(story.at) < CARD_MS;
  const link = safeHttpUrl(story.links?.[0]?.link);
  const href = pages ? (card ? storyPath(section, story.id, lang) : `/day/${date}?lang=${lang}#${section}-${story.id}`) : card ? appStoryPath(section, story.id) : (link ?? "");
  return { id: `${section}:${story.id}`, title: story.title, ...(written !== lang ? { lang: written } : {}), href, ...(!pages && !card ? { away: true } : {}), at: story.at, section, source: story.outlets.slice(0, 3).join(", ") };
}
function lineRow(x: Line, lang: string): Row {
  const written = x.section === "vn" ? "vi" : "en";
  return { id: x.id, title: x.shown ?? x.title, ...(!x.shown && written !== lang ? { lang: written } : {}), href: safeHttpUrl(x.link) ?? "", away: true, at: x.at, section: x.section, source: x.source };
}

/** The nearest names we know: words of the glossary and large companies, the closest first. */
function closest(q: string, lang: LangCode, c: Corpus, pages: boolean): Row[] {
  const most = farthest(q);
  const near = wordEntries(lang).map((e) => ({ row: rowOf(e), off: Math.min(...e.names.map((n) => lettersOff(n, q, most))) }));
  const firms = closestCompanies(q, c.vn).map((x) => ({ row: companyRow(x.hit, lang, pages), off: x.off }));
  return [...near.filter((x) => x.off <= most), ...firms].sort((a, b) => a.off - b.off).slice(0, 3).map((x) => x.row);
}
