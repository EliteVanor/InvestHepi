/** V_39: two price histories from the same start. Only days on which both markets traded, so a holiday on one side draws no false step. Pure. */
import { dayIn } from "../dates";

export interface Beside {
  days: string[];
  a: number[];
  b: number[];
}
const DAYS = 60;
const LEAST = 10;
type Bar = { t: number; c: number };

export function sideBySide(a: Bar[], tzA: string, b: Bar[], tzB: string): Beside | null {
  const byDay = (bars: Bar[], tz: string) => new Map(bars.filter((x) => x.c > 0).map((x) => [dayIn(tz, x.t * 1000), x.c]));
  const [ma, mb] = [byDay(a, tzA), byDay(b, tzB)];
  const days = [...ma.keys()].filter((d) => mb.has(d)).sort().slice(-DAYS);
  if (days.length < LEAST) return null;
  const from100 = (m: Map<string, number>) => days.map((d) => (m.get(d)! / m.get(days[0])!) * 100);
  return { days, a: from100(ma), b: from100(mb) };
}
