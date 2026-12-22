/** V_36: what a yearly fee does. Each year the amount grows, then the fee is taken from the whole. Pure: the lesson's text, its picture and the calculator all use it. */
export function afterFees(amount: number, growthPct: number, feePct: number, years: number): number {
  return amount * ((1 + growthPct / 100) * (1 - feePct / 100)) ** years;
}
export const FEE_EXAMPLE = { amount: 10_000, growth: 5, low: 0.2, high: 1.5, years: 20 } as const;
export function feeExample(): { low: number; high: number; gap: number } {
  const { amount, growth, low, high, years } = FEE_EXAMPLE;
  const a = Math.round(afterFees(amount, growth, low, years) / 100) * 100;
  const b = Math.round(afterFees(amount, growth, high, years) / 100) * 100;
  return { low: a, high: b, gap: a - b };
}
