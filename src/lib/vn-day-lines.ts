/**
 * V_35: "Today in Vietnam" in words: the snapshot of vn-day.ts as lines a reader without a finance background can use.
 * Pure, and the same for the card, /day/vn and the 07:00 email. Every sentence is chosen by code from the numbers, so
 * none can say more than they do; a number that is not there takes its sentence with it.
 */
import { likeLine } from "./long/like-line";
import type { LikeToday } from "./long/math";
import { dayIn } from "./dates";
import type { MsgKey, T } from "./i18n/core";
import { langInfo, type LangCode } from "./languages";
import type { TermId } from "./terms/ids";
import { nextFtseStep } from "./vn-events";
import { oneStop } from "./one-stop";

export const DAYS_SHOWN = 20;
/** Troy ounces in one tael (lượng, 37.5 g). */
export const TAEL_OUNCES = 37.5 / 31.1034768;
/** HOSE's own sector indexes. */
export const SECTOR_INDEXES = ["VNFIN", "VNREAL", "VNIND", "VNMAT", "VNCONS", "VNCOND", "VNIT", "VNENE", "VNUTI", "VNHEAL"] as const;
export type SectorId = (typeof SECTOR_INDEXES)[number];

/** One day of a series; `net` null = the source has no number for it. */
export interface DayRow {
  date: string;
  net: number | null;
}
export interface GoldDay {
  date: string;
  sell: number;
  world: number;
  gap: number;
}
interface IndexDay {
  date: string;
  close: number;
  pct: number;
  /** All money traded on HOSE, in dong. */
  value: number | null;
  up?: number;
  down?: number;
  flat?: number;
}
export type DayPart = "market" | "flow" | "gold" | "dollar" | "sectors";
/** Dates are Hanoi days, money is full dong. `soFar`: the session was still open. */
export interface VnDay {
  at: string;
  missing: DayPart[];
  flow?: { date: string; net: number; streak: number; days: DayRow[]; soFar?: boolean };
  market?: IndexDay & { avg20: number | null; days: IndexDay[]; soFar?: boolean; like?: LikeToday };
  sectors?: { date: string; rows: { id: SectorId; pct: number }[]; soFar?: boolean };
  top?: { date: string; bought: { code: string; net: number }[]; sold: { code: string; net: number }[] };
  gold?: { date: string; at: string; buy: number; sell: number; change?: number; since?: string; world?: number; gap?: number; days: GoldDay[] };
  dollar?: { date: string; rate: number; pct: number; monthPct?: number };
}

export interface DayChart {
  kind: "bars" | "line";
  title: string;
  rows: { date: string; day: string; value: number | null; text: string }[];
}
export interface DayLine {
  id: string;
  label: string;
  value: string;
  /** What the value counts, when the number alone does not say ("per tael"). */
  unit?: string;
  tone?: "up" | "down";
  /** Always shown. */
  text: string[];
  /** Behind "More". */
  more: string[];
  day: string;
  source: string;
  term?: TermId;
  chart?: DayChart;
}

/** Under this, "bought more" would be noise: 20 billion dong, about 0.1% of a normal day. */
const EVEN_NET = 20e9;

/** Money and dates as each language writes them. */
export function dayWords(t: T, lang: LangCode) {
  const locale = langInfo(lang).locale;
  const compact = (n: number, digits: number) => {
    // Vietnamese says "13.850 tỷ", not "13,85 nghìn tỷ".
    if (lang === "vi" && n >= 1e12) return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0, maximumSignificantDigits: 4 }).format(n / 1e9)} tỷ`;
    return new Intl.NumberFormat(locale, { notation: "compact", compactDisplay: "long", maximumSignificantDigits: digits }).format(n);
  };
  return {
    dong: (n: number, digits = 3) => t("vd.dong", { n: compact(Math.abs(n), digits) }),
    short: (n: number) => compact(Math.abs(n), 3),
    rate: (n: number) => t("vd.dongs", { n: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n) }),
    index: (n: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n),
    pct: (n: number, digits = 0) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(Math.abs(n) / 100),
    move: (n: number) => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" }).format(n / 100).replace(/^-/, "\u2212"),
    day: (d: string) => new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")),
    list: (l: string[]) => new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(l),
  };
}

const sign = (n: number) => (n < 0 ? "\u2212" : "+");
const SECTOR_KEY: Record<SectorId, MsgKey> = {
  VNFIN: "sector.financials", VNREAL: "sector.realestate", VNIND: "sector.industrials", VNMAT: "sector.materials", VNCONS: "vd.cons",
  VNCOND: "vd.cond", VNIT: "sector.tech", VNENE: "sector.energy", VNUTI: "sector.utilities", VNHEAL: "sector.health",
};
export const sectorName = (t: T, id: SectorId) => t(SECTOR_KEY[id]);

export function dayLines(d: VnDay, t: T, lang: LangCode): DayLine[] {
  const w = dayWords(t, lang);
  // Short dates end in a full stop in some languages ("Jan."), and so does the sentence.
  const say = (key: MsgKey, vars?: Record<string, string | number>) => oneStop(t(key, vars));
  const on = (date: string, soFar?: boolean) => (soFar ? `${w.day(date)}, ${t("vd.soFar")}` : w.day(date));
  const out: DayLine[] = [];

  const m = d.market;
  if (m) {
    const text: string[] = [];
    if (m.up != null && m.down != null) {
      text.push(say("vd.m.breadth", { u: m.up, d: m.down, n: m.flat ?? 0 }));
      if (m.pct > 0.005 && m.down > m.up) text.push(say("vd.m.oddUp"));
      if (m.pct < -0.005 && m.up > m.down) text.push(say("vd.m.oddDown"));
    }
    if (m.like) text.push(likeLine(m.like, m.pct, t));
    const more: string[] = [];
    if (m.value) {
      const v = w.dong(m.value);
      // Half a day's money against whole days would always read "less".
      const vs = m.avg20 && !m.soFar ? (m.value / m.avg20 - 1) * 100 : null;
      more.push(vs == null ? say("vd.m.value", { v }) : Math.abs(vs) < 5 ? say("vd.m.valueUsual", { v }) : say(vs > 0 ? "vd.m.valueMore" : "vd.m.valueLess", { v, p: w.pct(vs) }));
    }
    out.push({ id: "market", label: t("vd.market"), value: `${w.index(m.close)} (${w.move(m.pct)})`, ...(Math.abs(m.pct) < 0.005 ? {} : { tone: m.pct > 0 ? "up" : "down" }), text: text.length ? text : more.splice(0), more, day: on(m.date, m.soFar), source: "VNDirect", term: "market-breadth" });
  }

  const g = d.gold;
  if (g) {
    const price = say("vd.g.price", { b: w.dong(g.buy, 4), s: w.dong(g.sell, 4) });
    const gap = g.gap != null && g.world ? say(g.gap >= 0 ? "vd.g.gapUp" : "vd.g.gapDown", { w: w.dong(g.world, 4), v: w.dong(g.gap), p: w.pct((g.gap / g.world) * 100) }) : null;
    const text = [gap ?? price];
    const more = gap ? [price] : [];
    if (g.change != null && g.since) more.push(g.change ? say(g.change > 0 ? "vd.g.up" : "vd.g.down", { v: w.dong(g.change), date: w.day(g.since) }) : say("vd.g.same", { date: w.day(g.since) }));
    if (g.gap != null) more.push(say("vd.g.calc"));
    const gaps = g.days.map((x) => x.gap);
    if (gaps.length >= 5 && Math.min(...gaps) > 0) more.push(say("vd.g.range", { n: gaps.length, a: w.dong(Math.min(...gaps)), b: w.dong(Math.max(...gaps)) }));
    out.push({
      id: "gold", label: t("vd.gold"), value: w.dong(g.sell, 4), unit: t("vd.g.per"), text, more, day: w.day(g.date), source: g.gap != null ? "CafeF, VNDirect" : "CafeF", term: "safe-haven",
      ...(g.days.length >= 5 ? { chart: { kind: "line", title: t("vd.g.chart"), rows: g.days.map((x) => ({ date: x.date, day: w.day(x.date), value: x.gap, text: `${x.gap < 0 ? "\u2212" : ""}${w.dong(x.gap)}` })) } } : {}),
    });
  }

  const f = d.flow;
  if (f) {
    const v = w.dong(f.net);
    const even = Math.abs(f.net) < EVEN_NET;
    const text = [say(even ? "vd.f.even" : f.net > 0 ? "vd.f.buy" : "vd.f.sell", { v })];
    if (!even && !f.soFar && f.streak >= 2) text.push(say(f.net > 0 ? "vd.f.streakBuy" : "vd.f.streakSell", { n: f.streak }));
    const known = f.days.filter((x) => x.net != null);
    const sum = known.reduce((a, x) => a + x.net!, 0);
    const more = known.length >= 5 ? [say(sum >= 0 ? "vd.f.sumBuy" : "vd.f.sumSell", { n: known.length, v: w.dong(sum) })] : [];
    if (d.top && d.top.date === f.date) {
      for (const side of ["bought", "sold"] as const) if (d.top[side].length) more.push(say(side === "bought" ? "vd.f.topBuy" : "vd.f.topSell", { list: w.list(d.top[side].map((x) => `${x.code} (${w.short(x.net)})`)) }));
    }
    out.push({
      id: "flow", label: t("vd.flow"), value: `${sign(f.net)}${v}`, ...(even ? {} : { tone: f.net > 0 ? "up" : "down" }), text, more, day: on(f.date, f.soFar), source: "VNDirect", term: "foreign-net-selling",
      ...(known.length >= 5 ? { chart: { kind: "bars", title: t("vd.f.chart"), rows: f.days.map((x) => ({ date: x.date, day: w.day(x.date), value: x.net, text: x.net == null ? t("vd.none") : `${sign(x.net)}${w.dong(x.net)}` })) } } : {}),
    });
  }

  const r = d.dollar;
  if (r) {
    const same = Math.abs(r.pct) < 0.05;
    const text = [say(same ? "vd.d.same" : r.pct > 0 ? "vd.d.up" : "vd.d.down", { v: w.rate(r.rate), p: w.pct(r.pct, 1) })];
    const more: string[] = [];
    if (r.monthPct != null) more.push(Math.abs(r.monthPct) < 0.05 ? say("vd.d.monthSame") : say(r.monthPct > 0 ? "vd.d.monthUp" : "vd.d.monthDown", { p: w.pct(r.monthPct, 1) }));
    out.push({ id: "dollar", label: t("vd.dollar"), value: w.rate(r.rate), text, more, day: w.day(r.date), source: "VNDirect", term: "exchange-rate" });
  }

  const s = d.sectors;
  if (s) {
    const named = (l: typeof s.rows) => w.list(l.map((x) => `${sectorName(t, x.id)} (${w.move(x.pct)})`));
    out.push({ id: "sectors", label: t("vd.sectors"), value: "", text: [say("vd.s.best", { list: named(s.rows.slice(0, 2)) }), say("vd.s.worst", { list: named(s.rows.slice(-2).reverse()) })], more: [], day: on(s.date, s.soFar), source: "VNDirect" });
  }

  const step = nextFtseStep(dayIn("Asia/Ho_Chi_Minh", new Date(d.at)));
  if (step) out.push({ id: "ftse", label: t("vd.ftse"), value: "", text: [say("vd.u.next", { date: w.day(step.date), a: w.pct(step.from), b: w.pct(step.to) })], more: [], day: "", source: "FTSE Russell", term: "market-upgrade" });
  return out;
}

/** The parts no source answered for, as one sentence; "" when all are here. */
export function dayMissing(d: VnDay, t: T, lang: LangCode): string {
  return d.missing.length ? t("vd.missing", { list: dayWords(t, lang).list(d.missing.map((p) => t(`vd.${p}` as MsgKey))) }) : "";
}
