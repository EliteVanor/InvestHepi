/**
 * V_33 "Ask about this story": the questions a card offers, made from its own fields (no AI). The page, the
 * story page's links (`&ask=<n>`) and Ask AI all read this one list, so a link carries a number, never words.
 */
import { symName } from "@/components/labels";
import type { T } from "../i18n/core";
import type { StoryCard } from "./types";

export function storyQuestions(card: Pick<StoryCard, "markets" | "past">, t: T): string[] {
  const market = card.markets[0];
  return [
    market ? t("ask.storyMarket", { name: symName(t, market.symbol) }) : t("ask.storySimple"),
    t("ask.storyChange"),
    card.past ? t("ask.storyPast") : market ? t("ask.storySimple") : "",
  ].filter(Boolean);
}
