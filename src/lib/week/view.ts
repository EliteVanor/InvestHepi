/** V_49: a week in sentences, for the page, the picture, the voice and the Sunday email: one source for all four. Pure. */
import { symName } from "@/components/labels";
import { signed } from "../home-lines";
import { HOME_IDS, type HomeId } from "../home-id";
import { HOME_MARKETS, localName, marketName } from "../home-markets";
import { makeT } from "../i18n";
import { langInfo, type LangCode } from "../languages";
import { addDays } from "../markets";
import { fillIn as fill } from "../one-stop";
import { SYMBOL_LABELS } from "../symbols";
import { daysOf } from "./math";
import type { MarketWeek, WeekData } from "./read";
import { STOCK_WORDS } from "../stock/words";
import { EARLY_CALLS } from "../track-view";
import { WEEK_WORDS } from "./words";

const at = (d: string) => new Date(`${d}T12:00:00Z`);
export function weekFormat(lang: LangCode) {
  const { locale } = langInfo(lang);
  const long = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const brief = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  return {
    range: (from: string, to: string) => long.formatRange(at(from), at(to)),
    brief: (d: string) => brief.format(at(d)),
    day: (d: string) => day.format(at(d)),
    list: (l: string[]) => list.format(l),
    index: (id: HomeId) => localName(HOME_MARKETS[id].index, SYMBOL_LABELS[HOME_MARKETS[id].index] ?? id, lang),
    market: (id: HomeId) => marketName(id, lang),
  };
}

/** Under this a market did not move. The same limit as the color of a number. */
const FLAT = 0.05;

/** The week in two or three sentences made by code. Empty when no close is known. */
export function weekShort(d: Pick<WeekData, "moves" | "home">, lang: LangCode): string[] {
  const w = WEEK_WORDS[lang];
  const f = weekFormat(lang);
  const moved = d.moves.filter((m): m is MarketWeek & { pct: number } => m.pct !== undefined);
  if (!moved.length) return [];
  const out: string[] = [];
  if (moved.length > 2) {
    const most = moved.reduce((a, b) => (Math.abs(b.pct) > Math.abs(a.pct) ? b : a));
    out.push(`${fill(w.rose, { k: moved.filter((m) => m.pct >= FLAT).length, n: moved.length })} ${fill(w.most, { m: `${f.index(most.id)} (${f.market(most.id)})`, p: signed(most.pct, lang) })}`);
  }
  const own = moved.find((m) => m.id === d.home);
  if (own?.like) out.push(fill(own.like.k ? w.like : w.like0, { m: f.index(own.id), p: signed(own.pct, lang), k: own.like.k, n: own.like.n }));
  return out;
}

const dayNames = (days: string[], f: ReturnType<typeof weekFormat>) => days.map(f.brief).join(", ");
/** Closes we do not have (a market without any is named alone), and days without trading, by market. A market closed all week says so in its row. */
export function weekGaps(d: Pick<WeekData, "moves">, lang: LangCode): { lacks: string | null; shut: string | null } {
  const w = WEEK_WORDS[lang];
  const f = weekFormat(lang);
  const say = (key: "missing" | "shut") => d.moves.filter((m) => m[key].length && m.shut.length < 5).map((m) => `${f.market(m.id)} (${dayNames(m[key], f)})`);
  const none = d.moves.length ? HOME_IDS.filter((id) => !d.moves.some((m) => m.id === id)).map((id) => f.market(id)) : [];
  const [lacks, shut] = [[...none, ...say("missing")], say("shut")];
  return { lacks: lacks.length ? fill(w.lacks, { l: lacks.join("; ") }) : null, shut: shut.length ? fill(w.shut, { l: shut.join("; ") }) : null };
}

/** "S&P 500 (US): +1.2%" for the first `most` markets, then gold, oil and the currency. */
export function weekMoves(d: Pick<WeekData, "moves" | "prices">, lang: LangCode, most = 3): string[] {
  const t = makeT(lang);
  const f = weekFormat(lang);
  return [
    ...d.moves.filter((m) => m.pct !== undefined).slice(0, most).map((m) => `${f.index(m.id)} (${f.market(m.id)}): ${signed(m.pct!, lang)}`),
    ...d.prices.map((p) => `${symName(t, p.symbol)}: ${signed(p.pct!, lang)}`),
  ];
}
export const weekTitle = (monday: string, lang: LangCode) => {
  const days = daysOf(monday);
  return `${WEEK_WORDS[lang].title}: ${weekFormat(lang).range(monday, days[6])}`;
};
/** A close from before this day is dated in the table: it is not the end of the week. */
export const weekEnds = (monday: string) => addDays(monday, 4);

/** How our model's calls of the week ended, and how often they were right next to "always up". Empty without calls. */
export function weekCalls({ calls }: Pick<WeekData, "calls">, lang: LangCode): string[] {
  const sw = STOCK_WORDS[lang];
  const pct = (n: number) => new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", maximumFractionDigits: 0 }).format(n);
  const ends = (["right", "wrong", "small", "open"] as const).flatMap((e) => (calls.ends[e] ? [`${calls.ends[e]} ${sw[e]}`] : []));
  const r = calls.rate;
  return [
    ...(ends.length ? [weekFormat(lang).list(ends)] : []),
    ...(r ? [`${fill(sw.callsRate, { p: pct(r.rate), n: r.n, a: pct(r.low), b: pct(r.high), u: pct(r.base) })}${r.n < EARLY_CALLS ? ` ${sw.callsFew}` : ""}`] : []),
  ];
}
