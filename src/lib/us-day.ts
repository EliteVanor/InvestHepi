/**
 * V_35: the day in the US in numbers for savers and borrowers ("Today in the US" on the US tab).
 *  - US Treasury's official daily file: what the government pays for 3 months, 2 years and 10 years (percent a year).
 *  - Bureau of Labor Statistics public API: consumer prices (CUUR0000SA0, not seasonally adjusted, the series the
 *    "than a year earlier" headline uses) and the unemployment rate (LNS14000000). Without a key it answers 25 requests a
 *    day per address and an address is shared on a cloud server, so both are kept 12 hours in Redis (`day:bls`); when it
 *    refuses, those two lines are left out.
 *  - VNDirect's daily euro rate.
 * Stocks up and down are left out: no free source answers a server that says what it is (Nasdaq refuses, Dec 22 2026).
 */
import { dayReader, getJson } from "./day-parts";
import { getJSON, setJSON } from "./store";
import { worldDaily } from "./worldmarket";
import type { MonthNumber, RateDay, UsDay, UsPart } from "./us-day-lines";

const BLS_KEY = "day:bls";
const BLS_MS = 12 * 3600_000;
const BLS_REST_MS = 3600_000;
const TOO_OLD_DAYS = 12;
/** A monthly number comes out up to six weeks after its month began to count; older than this, the source has stopped. */
const TOO_OLD_MONTH_DAYS = 100;

/** Month → value from a BLS reply, oldest first. Yearly averages (M13) and "-" (a month never collected) are no months. */
export function parseBls(j: unknown): { month: string; value: number }[] {
  const data = (j as { Results?: { series?: { data?: Record<string, string>[] }[] } })?.Results?.series?.[0]?.data;
  return (Array.isArray(data) ? data : [])
    .flatMap((r) => {
      const m = String(r.period).match(/^M(0[1-9]|1[0-2])$/);
      const value = Number(r.value);
      return m && /^\d{4}$/.test(r.year) && value > 0 ? [{ month: `${r.year}-${m[1]}`, value }] : [];
    })
    .sort((a, b) => a.month.localeCompare(b.month));
}

const yearBefore = (m: string) => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;

/** Prices against the same month a year earlier, for the newest month and the one before it. */
export function yearOnYear(rows: { month: string; value: number }[]): MonthNumber | null {
  const of = (i: number) => {
    const now = rows.at(i);
    const then = now && rows.find((r) => r.month === yearBefore(now.month));
    return now && then ? { month: now.month, value: Math.round((now.value / then.value - 1) * 1000) / 10 } : null;
  };
  const now = of(-1);
  return now ? { ...now, ...(of(-2) ? { before: of(-2)!.value } : {}) } : null;
}

export const newestMonth = (rows: { month: string; value: number }[]): MonthNumber | null => (rows.length ? { ...rows.at(-1)!, ...(rows.length > 1 ? { before: rows.at(-2)!.value } : {}) } : null);

interface Bls {
  at: number;
  inflation: MonthNumber | null;
  jobless: MonthNumber | null;
}

/** Both numbers in: good for 12 hours. One refused (usually the daily limit): asked again in an hour, not with every reader. */
const blsDue = (b: Bls) => b.at + (b.inflation && b.jobless ? BLS_MS : BLS_REST_MS);
let kept: Bls | null = null; // this instance's own copy, also while Redis refuses

async function bls(now: Date): Promise<Bls> {
  if (kept && now.getTime() < blsDue(kept)) return kept;
  const stored = await getJSON<Bls>(BLS_KEY).catch(() => null);
  if (stored && now.getTime() < blsDue(stored)) return (kept = stored);
  const had = stored ?? kept;
  const series = (id: string) => getJson(`https://api.bls.gov/publicAPI/v1/timeseries/data/${id}`).then(parseBls, () => []);
  const [prices, people] = await Promise.all([series("CUUR0000SA0"), series("LNS14000000")]);
  const [inflation, jobless] = [yearOnYear(prices), newestMonth(people)];
  // A refused number stands on the last one (its month is shown), and the next try is an hour away.
  kept = { at: inflation && jobless ? now.getTime() : now.getTime() - BLS_MS + BLS_REST_MS, inflation: inflation ?? had?.inflation ?? null, jobless: jobless ?? had?.jobless ?? null };
  if (!kept.inflation || !kept.jobless) kept.at = now.getTime();
  await setJSON(BLS_KEY, kept).catch(() => {});
  return kept;
}

export function assembleUs(p: Partial<Record<"m3" | "y2" | "y10" | "euro", RateDay[] | null>> & { bls?: Bls | null }, now: Date): UsDay {
  const out: UsDay = { at: now.toISOString(), missing: [] };
  const recent = (date: string, days: number) => now.getTime() - Date.parse(date) < days * 86_400_000;
  const daily = (l: RateDay[] | null | undefined) => (l && l.length >= 2 && recent(l.at(-1)!.date, TOO_OLD_DAYS) ? l : null);
  const monthly = (m: MonthNumber | null | undefined) => (m && recent(`${m.month}-01`, TOO_OLD_MONTH_DAYS) ? m : null);
  const put = <K extends UsPart>(k: K, v: UsDay[K] | null) => (v ? void (out[k] = v) : void out.missing.push(k));
  const [m3, y10, euro] = [daily(p.m3), daily(p.y10), daily(p.euro)];
  const two = daily(p.y2)?.find((d) => d.date === y10?.at(-1)!.date)?.value;
  put("save", m3 && { days: m3 });
  put("y10", y10 && { days: y10, ...(two != null ? { two } : {}) });
  put("inflation", monthly(p.bls?.inflation));
  put("jobless", monthly(p.bls?.jobless));
  put("euro", euro && { days: euro });
  return out;
}

const FRESH_MS = 30 * 60_000; // everything here is posted once a day or once a month

const reader = dayReader<UsDay>(
  () => FRESH_MS,
  async (now, part) => {
    const daysOf = (m: Awaited<ReturnType<typeof worldDaily>>, s: string): RateDay[] | null => m.get(s)?.map((b) => ({ date: new Date(b.t * 1000).toISOString().slice(0, 10), value: b.c })) ?? null;
    const [rates, euro, labor] = await Promise.all([
      part("rates", async () => {
        const m = await worldDaily(["^IRX", "2YY=F", "^TNX"], 45);
        return m.size ? { m3: daysOf(m, "^IRX"), y2: daysOf(m, "2YY=F"), y10: daysOf(m, "^TNX") } : null;
      }),
      part("euro", async () => daysOf(await worldDaily(["EURUSD=X"], 45), "EURUSD=X")),
      bls(now),
    ]);
    return assembleUs({ ...rates, euro, bls: labor }, now);
  },
);
export const usDay = reader.get;
/** Tests only. */
export const clearUsDay = () => {
  kept = null;
  reader.clear();
};
