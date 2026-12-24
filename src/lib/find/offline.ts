/** V_44: when the search does not answer (no network, too many questions), the glossary is searched on the device. */
import { loadTerms } from "../terms/load";
import { TERM_IDS } from "../terms/ids";
import { foldText, namesOf, NAMED, oneOff, scoreNames } from "./text";
import type { Found, Row } from "./types";

export async function findOffline(typed: string, lang: string): Promise<Found> {
  const q = foldText(typed);
  const { terms } = await loadTerms(lang);
  const all = TERM_IDS.map((id) => ({ id, title: terms[id].name, sub: terms[id].plain, names: namesOf(terms[id].name, ...terms[id].forms, id.replace(/-/g, " ")) }));
  const row = ({ id, title, sub }: (typeof all)[number]): Row => ({ id, title, sub, href: `/learn/${id}?lang=${lang}` });
  const hits = all.map((x) => ({ x, score: scoreNames(x.names, q) })).filter((r) => r.score);
  const near = !hits.some((h) => h.score >= NAMED);
  const rows = (near ? all.filter((x) => oneOff(x.names, q)) : hits.sort((a, b) => b.score - a.score).map((h) => h.x)).slice(0, 6).map(row);
  return { groups: rows.length ? [{ kind: "word", rows }] : [], near: near && rows.length > 0, closest: [], looked: { word: all.length, company: 0, page: 0, calendar: 0, story: 0, headline: 0 }, stored: true };
}
