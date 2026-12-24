/** Which stories are about a ticker, and a market's main call (the Predictions card, under the stories). */
import { mentionsIn } from "../mentions";
import type { Interest, NewsItem, Outlook } from "../types";
import type { StoryCard } from "./types";
import { cardMembers } from "./view";

/**
 * The stories behind a prediction call (owner decision 11): cards whose markets name the ticker or
 * whose member headlines mention it (original titles too, so a translated digest still matches).
 * Best-ranked cards first, at most `max`.
 */
export function relatedStories(ticker: string, cards: StoryCard[] | undefined, news: NewsItem[], max = 3): StoryCard[] {
  const sym = ticker.toUpperCase();
  return (cards ?? [])
    .filter((c) => c.markets.some((m) => m.symbol.toUpperCase() === sym) || cardMembers(c, news).some((n) => mentionsIn(n.title, sym) || (!!n.titleOrig && mentionsIn(n.titleOrig, sym))))
    .slice(0, max);
}

/**
 * The call a market shows when the Predictions card is folded on phones (fix-plan item 8): the first
 * group's benchmark call (groups in section order), else that group's first call, else the first call.
 */
export function mainCall(items: Outlook[], groups: Interest[] = []): Outlook | undefined {
  for (const g of groups) {
    const bench = g.tickers[0]?.toUpperCase();
    const hit = items.find((o) => o.ticker.toUpperCase() === bench) ?? items.find((o) => o.interest === g.name);
    if (hit) return hit;
  }
  return items[0];
}
