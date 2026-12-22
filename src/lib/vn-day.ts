/**
 * V_35: the day in Vietnam in numbers, for the "Today in Vietnam" card, /day/vn and the 07:00 Vietnam email: foreign
 * net buying, the money traded, stocks up and down, sectors, SJC gold with its gap to the world price, and the dollar.
 *
 * Sources, all keyless and tested on Dec 22 2026:
 *  - VNDirect `foreigns` (code STOCK_HOSE): full dong, put-through deals included (its Dec 17 total matches CafeF's,
 *    which says 1,054 billion bought is 8.28% of a day of 12,697 billion, put-through included). Posted by 15:00 Hanoi.
 *    A day the source missed comes as a row of zeros (Aug 28, Nov 23 2026): kept as "no number", never as zero.
 *  - VNDirect `vnmarket_prices`: the VN-Index with all money traded (matched + put-through) and stocks up and down,
 *    and HOSE's own ten sector indexes. Weekends and holidays have no row.
 *  - CafeF's SJC table: million dong per tael, one row a day (weekends too), and the world price in dollars.
 *  - VNDirect's daily dollar rate and spot gold (`worldDaily`).
 * Each part has its own read, time limit and last good value, so a source that fails takes away only its own line.
 * The sentences are in vn-day-lines.ts. No Redis command is used.
 */
import { isTradingDay, localNow } from "./markets";
import { dayIn } from "./dates";
import { worldDaily } from "./worldmarket";
import { DAYS_SHOWN, SECTOR_INDEXES, TAEL_OUNCES, type DayRow, type GoldDay, type SectorId, type VnDay } from "./vn-day-lines";

const HANOI = "Asia/Ho_Chi_Minh";
const VND = "https://api-finfo.vndirect.com.vn/v4";
const GOLD = "https://cafef.vn/du-lieu/Ajax/ajaxgoldpricehistory.ashx?index=1m";
/** Trading ends at 15:00; on Dec 22 2026 the day's total still grew by 6% between 15:02 and 15:12. */
const CLOSED_AT = 15 * 60 + 20;
/** Longer than the longest Tet break: an older number is not "today" in any sense and is left out. */
const TOO_OLD_DAYS = 12;

type Row = Record<string, unknown>;
const num = (v: unknown): number => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);
const rowsOf = (j: unknown): Row[] => {
  const d = (j as { data?: unknown })?.data;
  return Array.isArray(d) ? (d as Row[]) : [];
};
const newest = <T,>(l: T[], ok: (x: T) => boolean): T | undefined => [...l].reverse().find(ok);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const dateOf = (v: unknown) => String(v ?? "").slice(0, 10);

/** Net foreign buying per session, oldest first. A row with nothing bought and nothing sold is a day the source missed. */
export function parseFlow(j: unknown): { date: string; net: number | null }[] {
  const by = new Map<string, number | null>();
  for (const r of rowsOf(j)) {
    const date = dateOf(r.tradingDate);
    if (!isDate(date)) continue;
    const [buy, sell] = [num(r.buyVal), num(r.sellVal)];
    by.set(date, buy > 0 || sell > 0 ? buy - sell : null);
  }
  return [...by].map(([date, net]) => ({ date, net })).sort((a, b) => a.date.localeCompare(b.date));
}

export function parseIndex(j: unknown): NonNullable<VnDay["market"]>["days"] {
  const out = new Map<string, NonNullable<VnDay["market"]>["days"][number]>();
  for (const r of rowsOf(j)) {
    const date = dateOf(r.date);
    const [close, pct, value, up, down, flat] = [r.close, r.pctChange, r.accumulatedVal, r.advances, r.declines, r.noChange].map(num);
    if (r.code !== "VNINDEX" || !isDate(date) || !(close > 0) || !Number.isFinite(pct)) continue;
    out.set(date, { date, close, pct, value: value > 0 ? value : null, ...(up + down > 0 ? { up, down, flat: flat || 0 } : {}) });
  }
  return [...out.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** The newest day's sector indexes, best first; null unless nearly all of them are there. */
export function parseSectors(j: unknown): VnDay["sectors"] | null {
  const rows = rowsOf(j).map((r) => ({ id: String(r.code) as SectorId, date: dateOf(r.date), pct: num(r.pctChange) }));
  const date = rows.map((r) => r.date).filter(isDate).sort().at(-1);
  if (!date) return null;
  const list = SECTOR_INDEXES.flatMap((id) => rows.find((r) => r.id === id && r.date === date && Number.isFinite(r.pct)) ?? []).map(({ id, pct }) => ({ id, pct }));
  return list.length >= 8 ? { date, rows: list.sort((a, b) => b.pct - a.pct) } : null;
}

export function parseTop(j: unknown, side: "bought" | "sold"): { code: string; net: number }[] {
  return rowsOf(j)
    .map((r) => ({ code: String(r.code ?? ""), net: num(r.netVal) }))
    .filter((r) => /^[A-Z0-9]{3}$/.test(r.code) && (side === "bought" ? r.net > 0 : r.net < 0))
    .slice(0, 5);
}

/** SJC per Hanoi day in dong per tael, oldest first, and the world price in dollars now. */
export function parseGold(j: unknown): { days: { date: string; buy: number; sell: number; at: string }[]; world: number | null } {
  const d = (j as { Data?: { goldPriceWorlds?: Row; goldPriceWorldHistories?: Row[] } })?.Data;
  const by = new Map<string, { date: string; buy: number; sell: number; at: string }>();
  for (const r of Array.isArray(d?.goldPriceWorldHistories) ? d.goldPriceWorldHistories : []) {
    const [buy, sell, t] = [num(r.buyPrice) * 1e6, num(r.sellPrice) * 1e6, Date.parse(String(r.createdAt))];
    // Written in million dong per tael; anything far outside that is a changed unit, not a price.
    if (r.name !== "SJC" || !Number.isFinite(t) || !(buy > 2e7 && sell >= buy && sell < 2e9)) continue;
    const at = new Date(t).toISOString();
    const date = dayIn(HANOI, new Date(t));
    if (!by.has(date) || by.get(date)!.at < at) by.set(date, { date, buy, sell, at });
  }
  const world = num(d?.goldPriceWorlds?.price);
  return { days: [...by.values()].sort((a, b) => a.date.localeCompare(b.date)), world: world > 100 ? world : null };
}

/** The gap, one way for every day: SJC's selling price less world gold (dollars an ounce × ounces in a tael × dong per dollar). */
export function goldGap(sell: number, usdPerOunce: number, dongPerDollar: number): { world: number; gap: number } {
  const world = usdPerOunce * TAEL_OUNCES * dongPerDollar;
  return { world, gap: sell - world };
}

const tooOld = (date: string, today: string) => Date.parse(today) - Date.parse(date) > TOO_OLD_DAYS * 86_400_000;

/** Pure: the snapshot from the parsed parts (`null` = that source gave nothing usable). */
export function assemble(
  p: { flow: DayRow[] | null; index: NonNullable<VnDay["market"]>["days"] | null; sectors: VnDay["sectors"] | null; gold: ReturnType<typeof parseGold> | null; spot: DayRow[] | null; rate: DayRow[] | null; top: VnDay["top"] | null },
  now: Date,
): VnDay {
  const today = dayIn(HANOI, now);
  const soFar = (date: string) => date === today && localNow(now, HANOI).mins < CLOSED_AT;
  const out: VnDay = { at: now.toISOString(), missing: [] };

  const flowLast = newest(p.flow ?? [], (d) => d.net != null);
  if (p.flow && flowLast && !tooOld(flowLast.date, today)) {
    const days = p.flow.filter((d) => d.date <= flowLast.date);
    // Days in a row on the same side, back from the newest; a missing day ends the count (nobody knows its side).
    let streak = 0;
    for (const d of [...days].reverse()) {
      if (d.net == null || Math.sign(d.net) !== Math.sign(flowLast.net!)) break;
      streak++;
    }
    out.flow = { date: flowLast.date, net: flowLast.net!, streak, days: days.slice(-DAYS_SHOWN), ...(soFar(flowLast.date) ? { soFar: true } : {}) };
  } else out.missing.push("flow");

  const last = p.index?.at(-1);
  if (p.index && last && !tooOld(last.date, today)) {
    const before = p.index.slice(-DAYS_SHOWN - 1, -1).flatMap((d) => d.value ?? []);
    const avg = before.length >= 15 ? before.reduce((a, b) => a + b, 0) / before.length : null;
    out.market = { ...last, avg20: avg, days: p.index.slice(-DAYS_SHOWN), ...(soFar(last.date) ? { soFar: true } : {}) };
  } else out.missing.push("market");

  if (p.sectors && !tooOld(p.sectors.date, today)) out.sectors = { ...p.sectors, ...(soFar(p.sectors.date) ? { soFar: true } : {}) };
  else out.missing.push("sectors");

  if (p.top && (p.top.bought.length || p.top.sold.length)) out.top = p.top;

  const rate = p.rate?.filter((d) => d.net != null) ?? [];
  const rateNow = rate.at(-1);
  if (rateNow && rate.length >= 2 && !tooOld(rateNow.date, today)) {
    const monthAgo = newest(rate, (d) => Date.parse(rateNow.date) - Date.parse(d.date) >= 28 * 86_400_000);
    const pct = (from: number) => ((rateNow.net! - from) / from) * 100;
    out.dollar = { date: rateNow.date, rate: rateNow.net!, pct: pct(rate.at(-2)!.net!), ...(monthAgo ? { monthPct: pct(monthAgo.net!) } : {}) };
  } else out.missing.push("dollar");

  const g = p.gold?.days.at(-1);
  if (p.gold && g && !tooOld(g.date, today)) {
    const spotOn = new Map((p.spot ?? []).map((d) => [d.date, d.net]));
    const rateOn = new Map(rate.map((d) => [d.date, d.net]));
    // Only days on which all three prices exist; nothing is carried over from another day.
    const days: GoldDay[] = p.gold.days.flatMap((d) => {
      const [s, r] = [spotOn.get(d.date), rateOn.get(d.date)];
      return s && r ? [{ date: d.date, sell: d.sell, ...goldGap(d.sell, s, r) }] : [];
    });
    const gapNow = p.gold.world && out.dollar ? goldGap(g.sell, p.gold.world, out.dollar.rate) : null;
    const prev = p.gold.days.at(-2);
    out.gold = {
      date: g.date, at: g.at, buy: g.buy, sell: g.sell,
      ...(prev ? { change: g.sell - prev.sell, since: prev.date } : {}),
      ...(gapNow ? { world: gapNow.world, gap: gapNow.gap } : {}),
      days: days.filter((d) => d.date !== g.date || !gapNow).concat(gapNow ? [{ date: g.date, sell: g.sell, ...gapNow }] : []).slice(-DAYS_SHOWN),
    };
  } else out.missing.push("gold");
  return out;
}

/* ---------------------------------------------------------------- reading */

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { "User-Agent": "news-reader/1.0", Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}`);
  return res.json();
}

/** One part's last good value in this instance. Fresh for FRESH_MS while HOSE trades and until the totals are in, longer otherwise. */
const kept = new Map<string, { at: number; value: unknown }>();
const FRESH_MS = 10 * 60_000;
const CLOSED_FRESH_MS = 30 * 60_000; // gold and the dollar still move in the evening
const RETRY_MS = 60_000;
const STAND_IN_MS = 24 * 3600_000;

export function freshMs(now: Date): number {
  const { date, mins } = localNow(now, HANOI);
  return isTradingDay(date, HANOI) && mins >= 8 * 60 + 55 && mins < 16 * 60 + 30 ? FRESH_MS : CLOSED_FRESH_MS;
}

/** `read`'s value, kept; a failed or empty read stands on the last good one for a day (its own date is shown), and is tried again after a minute. */
async function part<T>(key: string, now: Date, read: () => Promise<T | null>): Promise<T | null> {
  const had = kept.get(key) as { at: number; value: T } | undefined;
  if (had && now.getTime() - had.at < freshMs(now)) return had.value;
  const got = await read().catch(() => null);
  if (got != null) kept.set(key, { at: now.getTime(), value: got });
  else if (had && now.getTime() - had.at < STAND_IN_MS) return had.value;
  return got;
}

const some = <T,>(l: T[]): T[] | null => (l.length ? l : null);
const back = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);

let last: { at: number; until: number; value: Promise<VnDay> } | null = null;

/** The snapshot, shared by every reader of this instance. Never throws: a dead source is named in `missing`. */
export function vnDay(now = new Date()): Promise<VnDay> {
  if (last && now.getTime() < last.until && now.getTime() >= last.at) return last.value;
  const value = read(now);
  const mine = { at: now.getTime(), until: now.getTime() + freshMs(now), value };
  last = mine;
  value.then((v) => v.missing.length && (mine.until = now.getTime() + RETRY_MS), () => (last = null));
  return value;
}

async function read(now: Date): Promise<VnDay> {
  const from = back(now, 45);
  const world = async (symbol: string): Promise<DayRow[] | null> => {
    const bars = (await worldDaily([symbol], 45)).get(symbol) ?? [];
    return some(bars.map((b) => ({ date: new Date(b.t * 1000).toISOString().slice(0, 10), net: b.c })));
  };
  const [flow, index, sectors, gold, spot, rate] = await Promise.all([
    part("flow", now, async () => some(parseFlow(await getJson(`${VND}/foreigns?q=code:STOCK_HOSE~tradingDate:gte:${from}&sort=tradingDate:desc&size=40&fields=tradingDate,buyVal,sellVal`)))),
    part("index", now, async () => some(parseIndex(await getJson(`${VND}/vnmarket_prices?q=code:VNINDEX~date:gte:${from}&sort=date:desc&size=40&fields=code,date,close,pctChange,accumulatedVal,advances,declines,noChange`)))),
    part("sectors", now, async () => parseSectors(await getJson(`${VND}/vnmarket_prices?q=code:${SECTOR_INDEXES.join(",")}~date:gte:${back(now, 14)}&sort=date:desc&size=30&fields=code,date,pctChange`))),
    part("gold", now, async () => {
      const g = parseGold(await getJson(GOLD));
      return g.days.length ? g : null;
    }),
    part("spot", now, () => world("XAUUSD=X")),
    part("rate", now, () => world("VND=X")),
  ]);
  const day = newest(flow ?? [], (d) => d.net != null)?.date;
  const top = day
    ? await part(`top:${day}`, now, async () => {
        const url = (dir: string) => `${VND}/foreigns?q=tradingDate:${day}~type:STOCK~floor:HOSE&sort=netVal:${dir}&size=5&fields=code,netVal`;
        const [b, s] = await Promise.all([getJson(url("desc")), getJson(url("asc"))]);
        return { date: day, bought: parseTop(b, "bought"), sold: parseTop(s, "sold") };
      })
    : null;
  for (const k of kept.keys()) if (k.startsWith("top:") && k !== `top:${day}`) kept.delete(k);
  return assemble({ flow, index, sectors, gold, spot, rate, top }, now);
}

/** Tests only. */
export function clearVnDay() {
  kept.clear();
  last = null;
}
