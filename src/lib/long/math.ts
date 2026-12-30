/**
 * V_40: the sums behind "The long view": falls and how long they lasted, the same amount every month, and how common a day's move is.
 * Pure and browser-safe. A row is [day, value], oldest first, the day as "YYYY-MM-DD" (a monthly series stands on the 1st).
 */
import { hardlyMoved } from "../hardly-moved";
import { DAY_MS } from "../dates";
export type Row = readonly [date: string, value: number];

const at = (d: string) => Date.parse(`${d}T12:00:00Z`);
export const daysBetween = (a: string, b: string) => Math.round((at(b) - at(a)) / DAY_MS);

/** `d` moved by whole years or months; the 31st of a shorter month is its last day. */
export function shift(d: string, months: number): string {
  const [y, m, day] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
}

/** The part of a series the reader asked for: from the last row on or before the start, so that ten years are ten years. */
export function since(rows: Row[], from: string): Row[] {
  const i = rows.findIndex(([d]) => d > from);
  return i < 0 ? rows.slice(-1) : rows.slice(Math.max(0, i - 1));
}

/** The first and the last value of a stretch, and the same growth as one steady rate a year (from two years on: a rate for months means nothing). */
export function growth(rows: Row[]): { pct: number; yearly?: number } | null {
  if (rows.length < 2) return null;
  const [d0, a] = rows[0];
  const [d1, b] = rows.at(-1)!;
  const years = daysBetween(d0, d1) / 365.25;
  return { pct: (b / a - 1) * 100, ...(years >= 1.95 ? { yearly: ((b / a) ** (1 / years) - 1) * 100 } : {}) };
}

export interface Fall {
  peak: string;
  low: string;
  /** From the peak to the lowest value, in % (negative). */
  pct: number;
  /** The first day back at the peak or above; null when it is not back yet. */
  back: string | null;
}

/**
 * Every fall of `least` % or more: from a record, down to the lowest value before that record is reached again. Counted over the whole
 * series, so a stretch never starts in the middle of a fall and calls that a record; `from` keeps those whose lowest day is in the stretch.
 */
export function falls(rows: Row[], { least = 10, from = "" }: { least?: number; from?: string } = {}): Fall[] {
  const out: Fall[] = [];
  let peak = 0;
  let low = 0;
  const close = (back: string | null) => {
    const pct = (rows[low][1] / rows[peak][1] - 1) * 100;
    if (pct <= -least && rows[low][0] >= from) out.push({ peak: rows[peak][0], low: rows[low][0], pct, back });
  };
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][1] >= rows[peak][1]) {
      if (low > peak) close(rows[i][0]);
      peak = low = i;
    } else if (low === peak || rows[i][1] < rows[low][1]) low = i;
  }
  if (rows.length && low > peak) close(null);
  return out.sort((a, b) => a.pct - b.pct);
}

/** Below its record right now, in % (0 = at it). */
export function belowPeak(rows: Row[]): { pct: number; peak: string } | null {
  if (!rows.length) return null;
  const top = rows.reduce((a, b) => (b[1] >= a[1] ? b : a));
  return { pct: (rows.at(-1)![1] / top[1] - 1) * 100, peak: top[0] };
}

export interface Plan {
  /** Payments made. */
  n: number;
  paid: number;
  value: number;
  /** The day the money was worth least compared with what had been paid in by then. */
  worst: { date: string; paid: number; value: number };
  /** Months, of `n`, that ended with less than had been paid in. */
  under: number;
  /** The days of the payments, for the savings account beside it. */
  days: string[];
  last: string;
}

/**
 * The same amount every month from `start` ("YYYY-MM"), at the first value of each month: when the 1st is a holiday or a weekend, the
 * next trading day. A month without any value (none is known) is paid on the next day there is one. Fees, tax and dividends are not in it.
 */
export function plan(rows: Row[], start: string, amount: number): Plan | null {
  const end = rows.at(-1)?.[0];
  if (!end || !(amount > 0) || rows[0][0].slice(0, 7) > start || start > end.slice(0, 7)) return null;
  const days: string[] = [];
  let units = 0;
  let paid = 0;
  let due = `${start}-01`;
  let worst: Plan["worst"] | null = null;
  let under = 0;
  for (const [i, [date, value]] of rows.entries()) {
    while (due <= date) {
      units += amount / value;
      paid += amount;
      days.push(date);
      due = shift(due, 1);
    }
    if (!paid) continue;
    const worth = units * value;
    if (!worst || worth / paid < worst.value / worst.paid) worst = { date, paid, value: worth };
    const monthEnds = rows[i + 1]?.[0].slice(0, 7) !== date.slice(0, 7);
    if (monthEnds && worth < paid * 0.99999) under++;
  }
  return worst ? { n: days.length, paid, value: units * rows.at(-1)![1], worst, under, days, last: end } : null;
}

/** The same payments on the same days in an account that pays `rate` % a year, up to `last`. */
export const savings = (days: string[], amount: number, rate: number, last: string): number => days.reduce((sum, d) => sum + amount * (1 + rate / 100) ** (daysBetween(d, last) / 365.25), 0);

/** One value a month: the average of its days (what the monthly sources publish), on the 1st. */
export function monthly(rows: Row[]): Row[] {
  const months = new Map<string, number[]>();
  for (const [d, v] of rows) (months.get(d.slice(0, 7)) ?? months.set(d.slice(0, 7), []).get(d.slice(0, 7))!).push(v);
  return [...months].map(([m, vs]) => [`${m}-01`, vs.reduce((a, b) => a + b, 0) / vs.length] as const);
}

/** A monthly series in another money: only months for which the rate is known. */
export function inMoney(rows: Row[], rate: Row[]): Row[] {
  const by = new Map(rate.map(([d, v]) => [d.slice(0, 7), v]));
  return rows.flatMap(([d, v]) => (by.has(d.slice(0, 7)) ? [[d, v * by.get(d.slice(0, 7))!] as const] : []));
}

/** Two series over the months both have, each from 100 at the first shared one. */
export function together(a: Row[], b: Row[]): [Row[], Row[]] | null {
  const [ma, mb] = [monthly(a), monthly(b)];
  const inB = new Set(mb.map(([d]) => d));
  const shared = new Set(ma.map(([d]) => d).filter((d) => inB.has(d)));
  if (shared.size < 3) return null;
  const from100 = (rows: Row[]) => {
    const own = rows.filter(([d]) => shared.has(d));
    return own.map(([d, v]) => [d, (v / own[0][1]) * 100] as const);
  };
  return [from100(ma), from100(mb)];
}

/** The year of the last value while it is not over (its last days have no value yet, or it still runs), else "". `today`: the UTC date. */
export const runningYear = (rows: Row[], today: string): string => {
  const last = rows.at(-1)![0];
  return last.slice(0, 4) === today.slice(0, 4) || last.slice(5) < "12-28" ? last.slice(0, 4) : "";
};

/** Each calendar year against the end of the year before; the last one may still be running. */
export function byYear(rows: Row[]): { year: string; pct: number; value: number }[] {
  const ends = new Map<string, number>();
  for (const [d, v] of rows) ends.set(d.slice(0, 4), v);
  const list = [...ends];
  return list.slice(1).map(([year, value], i) => ({ year, value, pct: (value / list[i][1] - 1) * 100 }));
}

export interface Stay {
  years: number;
  /** Start months, and how many of them ended below their start. */
  n: number;
  lower: number;
  /** In %: the lowest, the one in the middle and the highest. */
  worst: number;
  middle: number;
  best: number;
}
const STARTS_LEAST = 24;
/** Staying `years` from every start month there is. Null with too few starts. The starts overlap, so 200 of them are not 200 separate tries. */
export function stay(rows: Row[], years: number): Stay | null {
  const m = monthly(rows);
  const by = new Map(m);
  const all = m.flatMap(([d, v]) => {
    const end = by.get(shift(d, years * 12));
    return end ? [(end / v - 1) * 100] : [];
  });
  if (all.length < STARTS_LEAST) return null;
  all.sort((a, b) => a - b);
  const half = all.length >> 1;
  return { years, n: all.length, lower: all.filter((x) => x < 0).length, worst: all[0], middle: all.length % 2 ? all[half] : (all[half - 1] + all[half]) / 2, best: all.at(-1)! };
}

export interface LikeToday {
  /** Days that moved at least this much the same way. */
  k: number;
  /** Trading days looked at, all before this one. */
  n: number;
}
const YEAR_LEAST = 200;
/** How often in the year before `session` a day moved as much as `pct` in the same direction. Null with too few days to call it a year, or for a day that hardly moved. */
export function likeToday(closes: Row[], session: string, pct: number): LikeToday | null {
  if (!Number.isFinite(pct) || hardlyMoved(pct)) return null;
  const from = shift(session, -12);
  const before = closes.filter(([d, v]) => d < session && v > 0);
  const moves = before.flatMap(([d, v], i) => (i && d >= from ? [(v / before[i - 1][1] - 1) * 100] : []));
  if (moves.length < YEAR_LEAST) return null;
  // Compared as they are shown, with two digits: 0.4999 is not smaller than 0.50.
  const size = (x: number) => Math.round(Math.abs(x) * 100);
  return { k: moves.filter((m) => Math.sign(m) === Math.sign(pct) && size(m) >= size(pct)).length, n: moves.length };
}

/** At most `most` points for a drawing, keeping each bucket's lowest and highest so that no fall is smoothed away. */
export function thin(rows: Row[], most = 400): Row[] {
  if (rows.length <= most) return rows;
  const size = rows.length / (most / 2);
  const keep = new Set([0, rows.length - 1]);
  for (let b = 0; b < most / 2; b++) {
    let [lo, hi] = [Math.floor(b * size), Math.floor(b * size)];
    for (let i = lo; i < Math.min(rows.length, Math.floor((b + 1) * size)); i++) {
      if (rows[i][1] < rows[lo][1]) lo = i;
      if (rows[i][1] > rows[hi][1]) hi = i;
    }
    keep.add(lo).add(hi);
  }
  return [...keep].sort((a, b) => a - b).map((i) => rows[i]);
}
