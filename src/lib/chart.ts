/**
 * Chart series (the source adapters behind the current quote, quote.ts). Sources, in order, per symbol type:
 *   Vietnamese (*.VN):  DNSE → Vietcap → VNDirect (daily only) → Yahoo (stocks only)
 *   US stocks and ETFs: Yahoo → Eastmoney (1D, 5D lines) → Nasdaq → Finnhub (1D: the current quote only)
 *   Everything else:    Yahoo (rate-limit aware, see yahoo.ts) → Nasdaq public API (NDX, COMP) → Eastmoney → VNDirect world
 * Stooq was dropped (it now serves a JavaScript bot check). Results are cached in memory per range.
 *
 * The freshness check (`upToDate`, Dec 17 2026): a source's answer is used only if it is current (a
 * 1-day line updated in the last 20 minutes while the session is open, else the latest finished
 * session; daily ranges may lag one session while daily rows are posted). An answer that isn't current
 * is kept aside and the next source is tried; only when none is current does the newest of them win.
 * Nasdaq refused cloud servers from about Dec 15 2026 and answered old saved data with no error, which
 * is why every source is checked, not just asked. Daily ranges of US stocks and ETFs that end before the
 * latest finished session get that session's close (and the one before) from Finnhub (`mergeFinnhub`).
 */
import { VN_INDEXES, dnseBars, isVnSymbol, resetVnSources, vietcapBars, vndirectDaily, type DnseRes, type VietcapFrame } from "./vnmarket";
import { getJSON, setJSON } from "./store";
import { PROXIES, exchangeTz, symLabel } from "./symbols";
import { SAME_HOURS_ETF, estimateFromEtf, hasWorldDaily, worldDaily } from "./worldmarket";
import { currencyDays, isCurrency, yahooCooling, yahooJson } from "./yahoo";
import { dayIn, hanoiDay, NY } from "./dates";
import { emSession, hasEastmoney } from "./eastmoney";
import { SESSIONS as EXCHANGE_HOURS, addDays, calendarKey, closeMinsOn, isTradingDay, lastFinishedSession, localNow, sessionClosed } from "./markets";
import { emUsSeries, type EmSession } from "./eastmoney";
import { finnhubQuote, isFinnhubSymbol, prevTradingDay, type FinnhubQuote } from "./finnhub";
import { isStale } from "./quote-view";
import { nasdaqGet, resetNasdaq } from "./nasdaq";
import { dateFmt } from "./intl";


export type ChartRange = "1d" | "5d" | "1mo" | "6mo" | "1y";
export const CHART_RANGES: ChartRange[] = ["1d", "5d", "1mo", "6mo", "1y"];

export interface Bar {
  t: number; // unix seconds
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export type PriceSource = "yahoo" | "nasdaq" | "dnse" | "vietcap" | "vndirect" | "vndirect-world" | "eastmoney" | "finnhub";

export interface ChartData {
  symbol: string;
  range: ChartRange;
  bars: Bar[];
  price: number;
  prevClose: number;
  changePct: number;
  dayHigh?: number;
  dayLow?: number;
  volume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  currency?: string;
  name?: string;
  asOf: number; // unix seconds of last trade
  source: PriceSource;
  /** Every source failed; this is the last good daily data we saved. */
  stale?: boolean;
  /** Priced from this tracking ETF (see PROXIES). */
  proxy?: string;
  /** Real level carried forward by this same-hours ETF's move since the last official close (worldmarket.ts). */
  estimatedVia?: string;
  /** Daily closes only (no intraday source for this market): bars are whole sessions. */
  dailyOnly?: boolean;
  /** Price and previous close are official; only the intraday path is this same-hours ETF's, rescaled. */
  shapeVia?: string;
  /** 1-day only: the latest pre-market or after-hours print, kept out of `price` and `bars` (Nasdaq). */
  extended?: { kind: "pre" | "after"; price: number; asOf: number };
  /** Daily ranges: bars before this date may miss sessions (old saved history joined to Finnhub's latest closes). */
  freshFrom?: string;
  /** Daily ranges: the latest close(s) were added from this source (Finnhub) after the daily source lagged. */
  closeVia?: string;
}

const INTERVAL: Record<ChartRange, string> = { "1d": "1m", "5d": "5m", "1mo": "60m", "6mo": "1d", "1y": "1d" };
const TTL_MS: Record<ChartRange, number> = { "1d": 20_000, "5d": 60_000, "1mo": 5 * 60_000, "6mo": 30 * 60_000, "1y": 60 * 60_000 };

const cache = new Map<string, { at: number; data: ChartData }>();
const STALE_CACHE_MS = 15 * 60_000;
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);

/** Parse Yahoo's v8 chart JSON. Exported for tests. */
export function parseYahooChart(j: unknown, symbol: string, range: ChartRange): ChartData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = (j as any)?.chart?.result?.[0];
  if (!r) throw new Error("no chart result");
  const ts: number[] = r.timestamp ?? [];
  const q = r.indicators?.quote?.[0] ?? {};
  const bars: Bar[] = [];
  ts.forEach((t, i) => {
    const c = q.close?.[i];
    if (c == null) return;
    bars.push({ t, o: q.open?.[i] ?? c, h: q.high?.[i] ?? c, l: q.low?.[i] ?? c, c, v: q.volume?.[i] ?? 0 });
  });
  const m = r.meta ?? {};
  if (isCurrency(symbol) && (range === "6mo" || range === "1y")) {
    const by = new Map(bars.map((b) => [dayIn("Europe/London", b.t * 1000), b]));
    const days = currencyDays(bars.map((b) => [b.t, b.c]), m.fulldayPrice, Number((m.fulldayPrice - m.fulldayChange).toFixed(6)));
    // Too few are left when Yahoo missed days (the yuan): the next source has them.
    if (days.length < bars.length / 2) throw new Error("yahoo: days missing");
    bars.splice(0, bars.length, ...days.map(([t, c]) => {
      const b = by.get(dayIn("Europe/London", t * 1000)) ?? { o: c, h: c, l: c };
      return { t, o: b.o, h: Math.max(b.h, c), l: Math.min(b.l, c), c, v: 0 };
    }));
  }
  const price: number = m.regularMarketPrice ?? bars.at(-1)?.c ?? NaN;
  // For 1d the chart's previous close is yesterday's close; for longer ranges it's the close before the window.
  const prevClose: number = (range === "1d" ? m.chartPreviousClose ?? m.previousClose : m.previousClose ?? m.chartPreviousClose) ?? bars[0]?.o ?? price;
  if (!Number.isFinite(price)) throw new Error("no price");
  // Yahoo has the VN-Index but only as a single point; a chart needs a series.
  if (bars.length < 2 && range !== "1d") throw new Error("yahoo: no series");
  return {
    symbol,
    range,
    bars,
    price,
    prevClose,
    changePct: pct(price, prevClose),
    dayHigh: m.regularMarketDayHigh,
    dayLow: m.regularMarketDayLow,
    volume: m.regularMarketVolume,
    fiftyTwoWeekHigh: m.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: m.fiftyTwoWeekLow,
    currency: m.currency === "GBp" ? "GBX" : m.currency, // pence: as pounds a holding would be worth a hundred times too much
    name: m.longName ?? m.shortName,
    asOf: m.regularMarketTime ?? bars.at(-1)?.t ?? Math.floor(Date.now() / 1000),
    source: "yahoo",
  };
}

async function yahooChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const prepost = range === "1d" ? "&includePrePost=false" : "";
  const j = await yahooJson(`/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${INTERVAL[range]}${prepost}`);
  return parseYahooChart(j, symbol, range);
}

/* --------------------------------------------------------------- Nasdaq */

/** Nasdaq's public quote API (US stocks, ETFs and the Nasdaq indexes, no key). Prices come as "$123.45". */
const nasdaqNum = (v: unknown) => Number(String(v ?? "").replace(/[$,%]/g, ""));
const NASDAQ_INDEX: Record<string, string> = { "^NDX": "NDX", "^IXIC": "COMP" };

async function nasdaqJson(path: string, classes: string[]): Promise<{ data: unknown; cls: string }> {
  let last = "";
  for (const cls of classes) {
    const res = await nasdaqGet(`/api/quote/${path}${path.includes("?") ? "&" : "?"}assetclass=${cls}`);
    if (!res.ok) {
      last = String(res.status);
      continue;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const j: any = await res.json();
    if (j?.data) return { data: j.data, cls };
    last = "no data";
  }
  throw new Error(`nasdaq ${last}`);
}

/**
 * Nasdaq's intraday `x` is New York wall-clock time written as if it were UTC (x = "04:00Z" for
 * "4:00 AM ET"). Shift it by New York's UTC offset at that moment so charts label the real time.
 * DST switches happen at 2 AM on a Sunday, when nothing trades, so the offset lookup is safe.
 */
export function nyWallToUtc(sec: number): number {
  const p = Object.fromEntries(
    dateFmt("en-US", { timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false })
      .formatToParts(new Date(sec * 1000))
      .map((x) => [x.type, Number(x.value)]),
  );
  const wallAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) / 1000;
  return sec + (sec - wallAsUtc); // offset is negative in New York, so this adds 4-5 hours
}

/**
 * Nasdaq's 1-day series runs 04:00-20:00 New York and its `lastSalePrice` includes after hours, so the
 * bars and the price are the latest day's regular session only (9:30-16:00); the last print outside it
 * is `extended`. Before the open there is no regular price yet: the bars are the pre-market path and
 * the price is the previous close. Its `previousClose` field is unreliable and sometimes missing; it is
 * never replaced by the first (04:00) bar: the current-quote module takes it from the daily history.
 * Exported for tests.
 */
export function parseNasdaqIntraday(d: unknown, symbol: string): ChartData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = d as any;
  const pts: { x: number; y: unknown }[] = data?.chart ?? [];
  const all: Bar[] = pts
    .map((p) => ({ t: nyWallToUtc(Math.floor(Number(p.x) / 1000)), c: nasdaqNum(p.y) }))
    .filter((p) => p.t > 0 && p.c > 0)
    .sort((a, b) => a.t - b.t)
    .map((p) => ({ t: p.t, o: p.c, h: p.c, l: p.c, c: p.c, v: 0 }));
  if (all.length < 2) throw new Error("nasdaq: no intraday data");
  const ny = (b: Bar) => localNow(b.t * 1000, NY);
  const lastDay = ny(all.at(-1)!).date;
  const day = all.filter((b) => ny(b).date === lastDay);
  // The day's own close (13:00 on an early-close day like Nov 27): prints after it are extended hours.
  const { open } = EXCHANGE_HOURS[NY];
  const close = closeMinsOn(NY, lastDay);
  const regular = day.filter((b) => ny(b).mins >= open && ny(b).mins <= close);
  const after = day.filter((b) => ny(b).mins > close);
  const pre = day.filter((b) => ny(b).mins < open);
  const prevClose = nasdaqNum(data?.previousClose) || NaN;
  const ext = (kind: "pre" | "after", b?: Bar) => (b ? { extended: { kind, price: b.c, asOf: b.t } } : {});
  if (regular.length) {
    const price = regular.at(-1)!.c;
    return { symbol, range: "1d", bars: regular, price, prevClose, changePct: pct(price, prevClose), asOf: regular.at(-1)!.t, source: "nasdaq", ...ext("after", after.at(-1)) };
  }
  const bars = pre.length ? pre : day;
  return { symbol, range: "1d", bars, price: prevClose, prevClose, changePct: 0, asOf: bars.at(-1)!.t, source: "nasdaq", ...ext("pre", pre.at(-1)) };
}

/** Exported for tests. */
export function parseNasdaqHistorical(d: unknown, symbol: string, range: ChartRange): ChartData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: any[] = (d as any)?.tradesTable?.rows ?? [];
  const bars: Bar[] = rows
    .map((r) => {
      const [m, day, y] = String(r.date).split("/").map(Number);
      const c = nasdaqNum(r.close);
      return { t: Math.floor(Date.UTC(y, m - 1, day, 21) / 1000), o: nasdaqNum(r.open) || c, h: nasdaqNum(r.high) || c, l: nasdaqNum(r.low) || c, c, v: nasdaqNum(r.volume) };
    })
    .filter((b) => b.c > 0 && Number.isFinite(b.t))
    .sort((a, b) => a.t - b.t);
  if (bars.length < 2) throw new Error("nasdaq: no history");
  const last = bars.at(-1)!;
  return { symbol, range, bars, price: last.c, prevClose: bars.at(-2)!.c, changePct: pct(last.c, bars.at(-2)!.c), asOf: last.t, source: "nasdaq" };
}

async function nasdaqChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const idx = NASDAQ_INDEX[symbol];
  if (!idx && /[=^]|-USD$|\./.test(symbol)) throw new Error("nasdaq: unsupported symbol");
  // Share classes: Yahoo writes BRK-B, Nasdaq writes BRK.B.
  const code = encodeURIComponent(idx ?? symbol.replace(/^([A-Z]{1,5})-([A-Z])$/, "$1.$2"));
  const classes = idx ? ["index"] : ["stocks", "etf"];
  if (range === "1d") return parseNasdaqIntraday((await nasdaqJson(`${code}/chart`, classes)).data, symbol);
  const days = { "5d": 10, "1mo": 35, "6mo": 190, "1y": 370 }[range];
  const from = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  const d = await nasdaqJson(`${code}/historical?fromdate=${from}&limit=400`, classes);
  return parseNasdaqHistorical(d.data, symbol, range);
}

/* ------------------------------------------------------------- Vietnam */

const VN_PLAN: Record<ChartRange, { dnse: DnseRes; days: number; vietcap: VietcapFrame; count: number; sessions?: number }> = {
  "1d": { dnse: "1", days: 5, vietcap: "ONE_MINUTE", count: 600, sessions: 1 },
  "5d": { dnse: "5", days: 10, vietcap: "ONE_HOUR", count: 60, sessions: 5 },
  "1mo": { dnse: "1H", days: 35, vietcap: "ONE_HOUR", count: 160 },
  "6mo": { dnse: "1D", days: 190, vietcap: "ONE_DAY", count: 130 },
  "1y": { dnse: "1D", days: 375, vietcap: "ONE_DAY", count: 260 },
};

/** Build ChartData from VN bars; intraday ranges keep the last N sessions and use yesterday's close. */
function vnChartData(symbol: string, range: ChartRange, all: Bar[], daily: Bar[] | null, source: PriceSource): ChartData {
  const plan = VN_PLAN[range];
  let bars = all;
  if (plan.sessions) {
    const days = [...new Set(all.map((b) => hanoiDay(b.t)))];
    const keep = new Set(days.slice(-plan.sessions));
    bars = all.filter((b) => keep.has(hanoiDay(b.t)));
  }
  if (bars.length < 1) throw new Error(`${source}: no data`);
  const last = bars.at(-1)!;
  const lastDay = hanoiDay(last.t);
  const ref = daily ?? all;
  const prevDaily = ref.filter((b) => hanoiDay(b.t) < lastDay).at(-1)?.c;
  const prevClose = prevDaily ?? (bars.length > 1 ? bars.at(-2)!.c : last.c);
  const today = bars.filter((b) => hanoiDay(b.t) === lastDay);
  const year = range === "1y" ? bars : null;
  return {
    symbol,
    range,
    bars,
    price: last.c,
    prevClose,
    changePct: pct(last.c, prevClose),
    dayHigh: today.length ? Math.max(...today.map((b) => b.h)) : undefined,
    dayLow: today.length ? Math.min(...today.map((b) => b.l)) : undefined,
    volume: plan.dnse === "1D" ? last.v : today.reduce((a, b) => a + b.v, 0) || undefined,
    ...(year ? { fiftyTwoWeekHigh: Math.max(...year.map((b) => b.h)), fiftyTwoWeekLow: Math.min(...year.map((b) => b.l)) } : {}),
    currency: VN_INDEXES[symbol] ? undefined : "VND",
    name: VN_INDEXES[symbol]?.name,
    asOf: last.t,
    source,
  };
}

/**
 * Daily bars used only for the previous close of intraday charts. They change once a day, so they're
 * kept 15 minutes: the strip polls every symbol's 1-day chart, and this halves those requests.
 * (DNSE's daily series doesn't include today's bar during the session, so it can't be the live price.)
 */
const dailyRef = new Map<string, { at: number; bars: Bar[] }>();
async function dnseDailyRef(symbol: string): Promise<Bar[] | null> {
  const hit = dailyRef.get(symbol);
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.bars;
  const bars = await dnseBars(symbol, "1D", 12).catch(() => null);
  if (bars) dailyRef.set(symbol, { at: Date.now(), bars });
  if (dailyRef.size > 300) dailyRef.delete(dailyRef.keys().next().value!);
  return bars ?? hit?.bars ?? null;
}

async function dnseChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const plan = VN_PLAN[range];
  const [bars, daily] = await Promise.all([dnseBars(symbol, plan.dnse, plan.days), plan.dnse === "1D" ? null : dnseDailyRef(symbol)]);
  return vnChartData(symbol, range, bars, daily, "dnse");
}

async function vietcapChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const plan = VN_PLAN[range];
  const [bars, daily] = await Promise.all([
    vietcapBars(symbol, plan.vietcap, plan.count),
    plan.vietcap === "ONE_DAY" ? null : vietcapBars(symbol, "ONE_DAY", 8).catch(() => null),
  ]);
  return vnChartData(symbol, range, bars, daily, "vietcap");
}

async function vndirectChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const days = { "1d": 10, "5d": 10, "1mo": 25, "6mo": 130, "1y": 260 }[range];
  const bars = (await vndirectDaily([symbol], days)).get(symbol);
  if (!bars) throw new Error("vndirect: no data");
  // Daily bars only: show them as-is for every range (no intraday session filter).
  const d = vnChartData(symbol, range === "1y" ? "1y" : "6mo", bars, null, "vndirect");
  return { ...d, range };
}


/* ------------------------------------------------------- world (VNDirect) */

const SESSIONS: Record<ChartRange, number> = { "1d": 5, "5d": 10, "1mo": 22, "6mo": 126, "1y": 252 };
const etfDate = (s: string, t: number) => dayIn(exchangeTz(s), t * 1000);

/**
 * Real index / futures / FX levels from VNDirect's daily closes. For US-hours markets with a same-hours
 * ETF, a newer ETF session extends the series as an estimate (1D/5D: the ETF's intraday path scaled to
 * the official level; longer ranges: one estimated bar). Everything else is daily closes, labeled so.
 */
async function worldChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const daily = (await worldDaily([symbol])).get(symbol);
  if (!daily || daily.length < 2) throw new Error("vndirect-world: no data");
  const etf = SAME_HOURS_ETF[symbol];
  const name = symLabel(symbol);
  if (etf) {
    try {
      const etfDaily = await getChart(etf, "1mo");
      const closes = collapseDaily(etf, etfDaily.bars);
      const offLast = daily.at(-1)!;
      const offDate = etfDate(etf, offLast.t);
      // The ETF's intraday session is the newest data: when it is newer than the official close, the
      // quote is an estimate for THAT session (official close x the ETF's move since its own previous
      // close), even if the ETF's daily history hasn't posted the session yet. Never the old close
      // relabelled as today.
      if (range === "1d") {
        const intra = await getChart(etf, range);
        const session = etfDate(etf, intra.asOf);
        // The ETF's previous session must be exactly the official close's date (no gap to guess across,
        // e.g. futures trading a day the ETF's exchange was shut), and its regular session must have begun.
        let prevSession = addDays(session, -1);
        while (!isTradingDay(prevSession, calendarKey(etf))) prevSession = addDays(prevSession, -1);
        if (!intra.stale && session > offDate && prevSession === offDate && intra.extended?.kind !== "pre" && intra.prevClose > 0) {
          const k = offLast.c / intra.prevClose;
          const bars = intra.bars.map((b) => ({ ...b, o: b.o * k, h: b.h * k, l: b.l * k, c: b.c * k, v: 0 }));
          return { symbol, range, bars, price: intra.price * k, prevClose: offLast.c, changePct: pct(intra.price, intra.prevClose), asOf: intra.asOf, source: "vndirect-world", estimatedVia: etf, name };
        }
      }
      const est = estimateFromEtf(daily, closes, (t) => etfDate(etf, t));
      if (est) {
        if (range === "1d" || range === "5d") {
          // The ETF's own intraday path, rescaled so its previous close sits on the official close.
          const intra = await getChart(etf, range);
          const k = est.prevClose / intra.prevClose;
          const bars = intra.bars.map((b) => ({ ...b, o: b.o * k, h: b.h * k, l: b.l * k, c: b.c * k, v: 0 }));
          return { symbol, range, bars, price: intra.price * k, prevClose: est.prevClose, changePct: intra.changePct, asOf: intra.asOf, source: "vndirect-world", estimatedVia: etf, name };
        }
        const t = Math.floor(Date.UTC(+est.date.slice(0, 4), +est.date.slice(5, 7) - 1, +est.date.slice(8, 10), 12) / 1000);
        const bars = [...daily, { t, o: est.prevClose, h: Math.max(est.prevClose, est.price), l: Math.min(est.prevClose, est.price), c: est.price, v: 0 }].slice(-SESSIONS[range]);
        return worldData(symbol, range, bars, { estimatedVia: etf });
      }
      // Same session in both: the official close is known; the ETF only supplies the intraday shape,
      // scaled so it ends exactly on the official close.
      if (range === "1d" || range === "5d") {
        const intra = await getChart(etf, range);
        if (etfDate(etf, intra.asOf) !== offDate) throw new Error("sessions differ");
        const k = offLast.c / intra.price;
        const bars = intra.bars.map((b) => ({ ...b, o: b.o * k, h: b.h * k, l: b.l * k, c: b.c * k, v: 0 }));
        const prev = daily.at(-2)!.c;
        return { symbol, range, bars, price: offLast.c, prevClose: prev, changePct: pct(offLast.c, prev), asOf: intra.asOf, source: "vndirect-world", shapeVia: etf, name };
      }
    } catch {}
  }
  return worldData(symbol, range, daily.slice(-SESSIONS[range]), { dailyOnly: true });
}

function worldData(symbol: string, range: ChartRange, bars: Bar[], extra: Partial<ChartData>): ChartData {
  const last = bars.at(-1)!;
  const prev = bars.at(-2)?.c ?? last.c;
  const year = bars.length > 150 ? bars : null;
  return {
    symbol, range, bars, price: last.c, prevClose: prev, changePct: pct(last.c, prev), asOf: last.t, source: "vndirect-world", name: symLabel(symbol),
    dayHigh: last.h, dayLow: last.l,
    ...(year ? { fiftyTwoWeekHigh: Math.max(...year.map((b) => b.h)), fiftyTwoWeekLow: Math.min(...year.map((b) => b.l)) } : {}),
    ...extra,
  };
}

/** Daily closes [exchange date, close] from any bars (intraday collapsed to each day's last bar). */
function collapseDaily(symbol: string, bars: Bar[]): [string, number][] {
  const m = new Map<string, number>();
  for (const b of bars) m.set(etfDate(symbol, b.t), b.c);
  return [...m.entries()];
}

/** A 1-day chart from Eastmoney's intraday series (indexes and WTI that have no other intraday source). */
async function eastmoneyChart(symbol: string, range: ChartRange): Promise<ChartData> {
  if (range !== "1d") throw new Error("eastmoney: 1-day only");
  const em = await emSession(symbol);
  if (!em) throw new Error("eastmoney: no data");
  return emChartData(symbol, em);
}

/** US stocks and ETFs from Eastmoney: the 1-day line, or 5 sessions thinned to 5-minute steps. */
async function eastmoneyUsChart(symbol: string, range: ChartRange): Promise<ChartData> {
  if (range !== "1d" && range !== "5d") throw new Error("eastmoney: 1D and 5D only");
  const em = await emUsSeries(symbol, range === "1d" ? 1 : 5);
  if (!em) throw new Error("eastmoney: no data");
  if (range === "1d") return emChartData(symbol, em);
  const pts = em.points.filter((_, i) => i % 5 === 0 || i === em.points.length - 1);
  const bars: Bar[] = pts.map(([t, c]) => ({ t, o: c, h: c, l: c, c, v: 0 }));
  // The latest session's previous close: the last price of the session before it.
  const day = (t: number) => dayIn(NY, t * 1000);
  const prev = em.points.filter(([t]) => day(t) < em.session).at(-1)?.[1] ?? em.preClose;
  return { symbol, range, bars, price: em.last, prevClose: prev, changePct: pct(em.last, prev), asOf: em.asOf, source: "eastmoney" };
}

/**
 * Last resort for a US stock's 1-day chart when no line is available: Finnhub's current quote as two
 * points, the session's open and now (or the close). Current, unlike an old saved line.
 */
async function finnhubChart(symbol: string, range: ChartRange): Promise<ChartData> {
  if (range !== "1d") throw new Error("finnhub: 1-day only");
  const q = await finnhubQuote(symbol);
  if (!q) throw new Error("finnhub: no data");
  const open = Math.floor(Date.UTC(+q.session.slice(0, 4), +q.session.slice(5, 7) - 1, +q.session.slice(8, 10)) / 1000) + nyOffsetOpen(q.session);
  const bars: Bar[] = [
    { t: Math.min(open, q.asOf - 60), o: q.open, h: q.open, l: q.open, c: q.open, v: 0 },
    { t: q.asOf, o: q.price, h: q.price, l: q.price, c: q.price, v: 0 },
  ];
  return { symbol, range, bars, price: q.price, prevClose: q.prevClose, changePct: pct(q.price, q.prevClose), dayHigh: q.high, dayLow: q.low, asOf: q.asOf, source: "finnhub" };
}
/** Seconds from UTC midnight to 09:30 New York on that date. */
const nyOffsetOpen = (date: string) => {
  const noonUtc = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 12) / 1000;
  const shift = nyWallToUtc(noonUtc) - noonUtc; // 4 or 5 hours
  return EXCHANGE_HOURS[NY].open * 60 + shift;
};

/** Bar time for a daily close (21:00 UTC, the convention of the daily sources above). */
const closeBarT = (date: string) => Math.floor(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 21) / 1000);

/**
 * Daily bars that end before Finnhub's latest sessions get them: the previous close, then the session's
 * close or, while it trades, its current price (the way Yahoo's daily series carry today's live point). When a session is missing between the old bars and these, `freshFrom`
 * says where the unbroken part starts (5D and 1M changes need it). Exported for tests.
 */
export function mergeFinnhub(d: ChartData, q: FinnhubQuote, now: Date | number): ChartData {
  if (!d.bars.length) return d;
  const lastDate = dayIn(NY, d.bars.at(-1)!.t * 1000);
  const add: Bar[] = [];
  if (q.prevSession > lastDate) add.push({ t: closeBarT(q.prevSession), o: q.prevClose, h: q.prevClose, l: q.prevClose, c: q.prevClose, v: 0 });
  if (q.session > lastDate) add.push({ t: sessionClosed(q.session, calendarKey(d.symbol), now) ? closeBarT(q.session) : q.asOf, o: q.open, h: q.high, l: q.low, c: q.price, v: 0 });
  if (!add.length) return d;
  const bars = [...d.bars, ...add];
  const last = bars.at(-1)!;
  const prev = bars.at(-2)!.c;
  const gap = add[0].t === closeBarT(q.prevSession) && prevTradingDay(q.prevSession, d.symbol) > lastDate;
  const out: ChartData = { ...d, bars, price: last.c, prevClose: prev, changePct: pct(last.c, prev), asOf: last.t, closeVia: "finnhub", ...(gap ? { freshFrom: dayIn(NY, add[0].t * 1000) } : {}) };
  delete out.stale;
  return out;
}

/**
 * The freshness check: is this answer current? 1D and 5D lines: updated in the last 20 minutes while
 * the session is open, otherwise of the latest finished session (the same rule as a quote's stale flag,
 * `isStale`). Daily ranges: the last bar may be one session behind the latest finished one (daily rows
 * are posted hours after the close). Exported for tests.
 */
export function upToDate(d: ChartData, now: Date | number): boolean {
  if (d.stale || !d.bars.length) return false;
  const series = d.proxy ?? d.estimatedVia ?? d.shapeVia ?? d.symbol;
  const session = dayIn(exchangeTz(series), d.asOf * 1000);
  if (d.range === "1d" || d.range === "5d") return !isStale({ symbol: d.symbol, intraday: !d.dailyOnly, asOf: d.asOf, session, via: d.proxy }, now);
  const want = lastFinishedSession(d.symbol, now, d.proxy);
  const cal = calendarKey(d.symbol, d.proxy);
  let grace = addDays(want, -1);
  while (!isTradingDay(grace, cal)) grace = addDays(grace, -1);
  return session >= grace;
}

function emChartData(symbol: string, em: EmSession): ChartData {
  const bars: Bar[] = em.points.map(([t, c]) => ({ t, o: c, h: c, l: c, c, v: 0 }));
  const ps = em.points.map(([, p]) => p);
  // A saved answer more than 10 minutes old isn't live any more: shown, but flagged stale (not intraday).
  const stale = em.savedAt != null && Date.now() - em.savedAt > 10 * 60_000;
  return { symbol, range: "1d", bars, price: em.last, prevClose: em.preClose, changePct: pct(em.last, em.preClose), dayHigh: Math.max(...ps), dayLow: Math.min(...ps), asOf: em.asOf, source: "eastmoney", name: symLabel(symbol), ...(stale ? { stale: true } : {}) };
}

/* ---------------------------------------------------------------- public */

export async function getChart(symbol: string, range: ChartRange): Promise<ChartData> {
  const key = `${symbol}|${range}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS[range]) return hit.data;
  const failed = misses.get(key);
  if (failed && Date.now() - failed.at < MISS_MS) throw new Error(failed.why);
  // Cloud IPs often get refused by one source, so try several in order and report every failure.
  const vn = isVnSymbol(symbol);
  const sources: [string, () => Promise<ChartData>][] = vn
    ? [
        ["dnse", () => dnseChart(symbol, range)],
        ["vietcap", () => vietcapChart(symbol, range)],
        ["vndirect", () => vndirectChart(symbol, range)],
        ...(VN_INDEXES[symbol] ? [] : ([["yahoo", () => yahooChart(symbol, range)]] as [string, () => Promise<ChartData>][])),
      ]
    : [
        ["yahoo", () => yahooChart(symbol, range)],
        // US stocks and ETFs: Eastmoney's line first (Nasdaq refuses cloud servers since ~Dec 15 2026), Nasdaq behind it.
        ...(isFinnhubSymbol(symbol) && (range === "1d" || range === "5d") ? ([["eastmoney", () => eastmoneyUsChart(symbol, range)]] as [string, () => Promise<ChartData>][]) : []),
        ["nasdaq", () => nasdaqChart(symbol, range)],
        ...(isFinnhubSymbol(symbol) && range === "1d" ? ([["finnhub", () => finnhubChart(symbol, range)]] as [string, () => Promise<ChartData>][]) : []),
        // Real intraday levels for indexes Yahoo would have served (Nikkei, Hang Seng, DAX, FTSE, ...).
        ...(range === "1d" && hasEastmoney(symbol) ? ([["eastmoney", () => eastmoneyChart(symbol, range)]] as [string, () => Promise<ChartData>][]) : []),
        // Real levels (daily, or estimated from a same-hours ETF) before falling back to an ETF's price.
        ...(hasWorldDaily(symbol) ? ([["vndirect-world", () => worldChart(symbol, range)]] as [string, () => Promise<ChartData>][]) : []),
      ];
  const errors: string[] = [];
  const keep = (data: ChartData) => {
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 400) cache.delete(cache.keys().next().value!);
    void saveDaily(data);
    return data;
  };
  // An answer that isn't current is kept aside while the next source is tried (see upToDate).
  let behind: ChartData | null = null;
  for (const [name, run] of sources) {
    try {
      let data = await run();
      if (!data.bars.length) throw new Error("empty");
      data = await withLatestCloses(data);
      if (upToDate(data, Date.now())) return keep(data);
      if (!behind || data.asOf > behind.asOf) behind = data;
      errors.push(`${name}: not current`);
    } catch (e) {
      errors.push((e as Error).message.slice(0, 80));
    }
  }
  if (behind) return keep(behind);
  // Serve the last good series rather than nothing; once it is older than 15 minutes it is stale, not live.
  if (hit) return Date.now() - hit.at > STALE_CACHE_MS ? { ...hit.data, stale: true } : hit.data;
  const px = PROXIES[symbol];
  if (px) {
    try {
      const d = await getChart(px, range);
      const data: ChartData = { ...d, symbol, proxy: px, name: `${px} ETF · ${symLabel(symbol)}` };
      cache.set(key, { at: Date.now(), data });
      return data;
    } catch (e) {
      errors.push(`${px}: ${(e as Error).message.slice(0, 60)}`);
    }
  }
  const saved = await savedDaily(symbol, range).catch(() => null);
  if (saved) return withLatestCloses(saved);
  misses.set(key, { at: Date.now(), why: errors.join(" · ") });
  if (misses.size > 500) misses.delete(misses.keys().next().value!);
  throw new Error(errors.join(" · "));
}

/**
 * The 1-day line of a Vietnamese share or index from the two sources that have its minutes, or null; `current` as in `upToDate`. Who reads many
 * of them asks for the rest in one request each (quote.ts), instead of one per share as `getChart` has to (V_59: 78 requests for 11 shares).
 */
export async function vnMinutes(symbol: string): Promise<{ data: ChartData; current: boolean } | null> {
  const key = `${symbol}|1d`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS["1d"]) return { data: hit.data, current: true };
  let behind: ChartData | null = null;
  for (const run of [dnseChart, vietcapChart]) {
    const data = await run(symbol, "1d").catch(() => null);
    if (!data?.bars.length) continue;
    if (upToDate(data, Date.now())) {
      cache.set(key, { at: Date.now(), data });
      return { data, current: true };
    }
    if (!behind || data.asOf > behind.asOf) behind = data;
  }
  return behind && { data: behind, current: false };
}

/** A symbol no source and no saved copy could price rests this long: before V_41 every request for a made-up one asked all of them again. */
const MISS_MS = 30_000;
const misses = new Map<string, { at: number; why: string }>();

/** Daily ranges of a US stock or ETF that end before the latest finished session: Finnhub's latest closes appended. */
async function withLatestCloses(d: ChartData): Promise<ChartData> {
  if (d.range === "1d" || d.range === "5d" || !isFinnhubSymbol(d.symbol) || d.proxy) return d;
  if (d.range === "1mo" && d.source === "yahoo") return d; // hourly bars, not daily
  const now = Date.now();
  if (dayIn(NY, d.bars.at(-1)!.t * 1000) >= lastFinishedSession(d.symbol, now)) return d;
  const q = await finnhubQuote(d.symbol);
  return q ? mergeFinnhub(d, q, now) : d;
}

/** A cached chart no older than `maxAgeMs`, or null (no request). */
export function cachedChart(symbol: string, range: ChartRange, maxAgeMs: number): ChartData | null {
  const hit = cache.get(`${symbol}|${range}`);
  return hit && Date.now() - hit.at < maxAgeMs ? hit.data : null;
}

/*
 * Last good daily history per symbol (Redis), so a rate-limited minute shows a slightly old chart
 * instead of "unavailable". Written at most every 6 hours per symbol, only from 6M/1Y loads.
 */
const savedAt = new Map<string, number>();
async function saveDaily(d: ChartData): Promise<void> {
  if (d.range !== "1y" && d.range !== "6mo") return;
  const k = `chart:${d.symbol}`;
  const prev = savedAt.get(k) ?? 0;
  if (Date.now() - prev < 6 * 3600_000) return;
  savedAt.set(k, Date.now());
  await setJSON(k, { ...d, bars: d.bars.slice(-260) }).catch(() => {});
}
async function savedDaily(symbol: string, range: ChartRange): Promise<ChartData | null> {
  const d = await getJSON<ChartData>(`chart:${symbol}`);
  if (!d?.bars?.length) return null;
  const n = { "1d": 2, "5d": 5, "1mo": 22, "6mo": 126, "1y": 252 }[range];
  const bars = d.bars.slice(-n);
  const last = bars.at(-1)!;
  const prev = d.bars.at(-2)?.c ?? last.c;
  return { ...d, range, bars, price: last.c, prevClose: prev, changePct: pct(last.c, prev), asOf: last.t, stale: true };
}

/** Tests only. */
export function clearPriceCaches() {
  cache.clear();
  misses.clear();
  resetNasdaq();
  resetVnSources();
}

export { yahooCooling };

export const SECTORS: { symbol: string; key: string }[] = [
  { symbol: "XLK", key: "tech" },
  { symbol: "SMH", key: "semis" },
  { symbol: "XLC", key: "comms" },
  { symbol: "XLY", key: "discretionary" },
  { symbol: "XLF", key: "financials" },
  { symbol: "XLI", key: "industrials" },
  { symbol: "XLV", key: "health" },
  { symbol: "XLE", key: "energy" },
  { symbol: "XLB", key: "materials" },
  { symbol: "XLP", key: "staples" },
  { symbol: "XLU", key: "utilities" },
  { symbol: "XLRE", key: "realestate" },
];

export function sectorsAsText(quotes: { symbol: string; changePct: number }[]): string {
  if (!quotes.length) return "(sector data unavailable)";
  return [...quotes]
    .sort((a, b) => b.changePct - a.changePct)
    .map((q) => `${SECTORS.find((s) => s.symbol === q.symbol)?.key ?? q.symbol} (${q.symbol}) ${q.changePct >= 0 ? "+" : ""}${q.changePct.toFixed(2)}%`)
    .join(", ");
}
