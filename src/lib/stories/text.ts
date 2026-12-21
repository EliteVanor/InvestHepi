/** V_33 "Copy as text": a story as plain lines for a chat (Zalo and Messenger show no formatting). */
import { symName } from "@/components/labels";
import { fmtPct } from "../format";
import type { T } from "../i18n/core";
import type { StoryCard } from "./types";

export function storyText(c: StoryCard, t: T): string {
  const part = (label: string, body?: string) => (body?.trim() ? ["", `${label}: ${body.trim()}`] : []);
  const markets = c.markets.map((m) => `• ${symName(t, m.symbol)}${typeof m.changePct === "number" && Number.isFinite(m.changePct) ? ` ${fmtPct(m.changePct)}` : ""}: ${m.text}`);
  return [
    c.title,
    "",
    c.what,
    ...part(t("story.why"), c.why),
    ...(markets.length ? ["", `${t("story.markets")}:`, ...markets] : []),
    ...part(t("story.world"), c.world),
    ...part(t("story.watch"), c.watch),
    ...part(t("story.sources"), c.outlets.join(", ")),
    "",
    t("story.trust"),
  ].join("\n");
}
