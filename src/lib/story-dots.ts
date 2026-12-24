/** V_47: the days of a company's longer stories on its chart. Pure: a story of a Sunday stands on the next trading day of the bars. */
export function storyDots(days: string[], barDays: string[]): string[] {
  const bars = [...new Set(barDays)].sort();
  if (!bars.length) return [];
  return [...new Set(days.filter((d) => d >= bars[0]).flatMap((d) => bars.find((b) => b >= d) ?? []))].sort();
}
