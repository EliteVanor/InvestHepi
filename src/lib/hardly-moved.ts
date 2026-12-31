/** A move that would round to 0.0%: said as "hardly moved" and shown without a color. One rule for every sentence and every number (V_63: it stood in seven files). */
export const hardlyMoved = (pct: number) => Math.abs(pct) < 0.05;
