/**
 * Ask AI: answers follow-up questions using only what the app already knows today
 * (briefings, headlines, prices, sectors, calendar, track record). Cites headlines as [n].
 */
import { calendarAsText } from "./calendar";
import { sectorsAsText } from "./chart";
import { langInfo } from "./languages";
import { complete, type ChatMessage } from "./llm";
import { macroAsText, quotesAsText } from "./market";
import { moodAsText } from "./mood";
import { technicalsAsText } from "./technicals";
import { pastView } from "./stories/past-view";
import type { StoryCard } from "./stories/types";
import { cardMembers, newsItemsOf } from "./stories/view";
import type { CalendarEvent, Digest, NewsItem } from "./types";

export interface AskSource {
  n: number;
  title: string;
  link: string;
  source: string;
}

/** The story a question is about, with the headlines behind it. */
export interface AskStory {
  card: StoryCard;
  news: NewsItem[];
}

/** The card `ref` names in the reader's own briefings (undefined when it has left them: the question is answered without it). */
export function storyFor(digests: Digest[], ref?: { section: string; id: string }): AskStory | undefined {
  const d = ref && digests.find((x) => x.section === ref.section);
  const card = d?.stories?.find((c) => c.id === ref!.id);
  return card ? { card, news: cardMembers(card, d!.news) } : undefined;
}

/** The whole card for the model: what the reader has in front of them when they ask. */
function storyAsText({ card }: AskStory): string {
  const past = pastView(card.past);
  return [
    `Title: ${card.title} (${card.outlets.length} outlets: ${card.outlets.join(", ")}; written ${card.explainedAt.slice(0, 16).replace("T", " ")} UTC)`,
    `What happened: ${card.what}`,
    `Why it matters: ${card.why}`,
    ...card.markets.map((m) => `Market ${m.symbol}${typeof m.changePct === "number" ? ` ${m.changePct.toFixed(1)}%` : ""}: ${m.text}`),
    ...(card.world ? [`Effect on the world: ${card.world}`] : []),
    ...(past.kind === "event" ? [`Similar past event: ${past.date}, ${past.event}. ${past.move}${past.different ? ` What is different now: ${past.different}` : ""}`] : []),
    ...(card.watch ? [`What to watch: ${card.watch}`] : []),
    ...(card.earlier ?? []).map((e) => `Earlier (${e.at.slice(0, 16).replace("T", " ")} UTC) this card said: ${e.what}`),
  ].join("\n");
}

export function buildAskContext(digests: Digest[], calendar: CalendarEvent[], trackRecord: string, positions?: string, predictions = "", story?: AskStory) {
  const seen = new Set<string>();
  const headlines: NewsItem[] = [];
  // The story's own headlines come first, so they are always among the ones the answer can cite.
  for (const n of story?.news.slice(0, 12) ?? []) if (!seen.has(n.id) && (seen.add(n.id), true)) headlines.push(n);
  for (const d of digests) for (const n of d.news.slice(0, 25)) if (!seen.has(n.id) && (seen.add(n.id), true)) headlines.push(n);
  const list = headlines.slice(0, 60);
  const main = digests.find((d) => d.section === "interests") ?? digests[0];
  const briefs = digests
    .map((d) => {
      const a = d.analysis;
      const stories = d.stories?.length ? `\nStories:\n${newsItemsOf(d).slice(0, 7).map((s) => `- ${s.title}: ${s.detail} Why it matters: ${s.why}`).join("\n")}` : "";
      return `## ${d.section.toUpperCase()} briefing (${d.generatedAt.slice(0, 16).replace("T", " ")} UTC)\n${a.headline}\n${a.summary.map((s) => `- ${s}`).join("\n")}${stories}${a.movers?.length ? `\nMovers: ${a.movers.map((m) => `${m.ticker} ${m.changePct.toFixed(1)}% (${m.why})`).join("; ")}` : ""}`;
    })
    .join("\n\n");
  const text = `${story ? `## The story the user is asking about\n${storyAsText(story)}\n\n` : ""}${briefs}
${predictions ? `\n## Predictions (the graded calls; daily = by that day's close, weekly = by the 5th session's close)\n${predictions}\n` : ""}
## Prices
${main ? quotesAsText(main.quotes) : "(n/a)"}

## Macro
${main?.macro ? macroAsText(main.macro) : "(n/a)"}

## Sectors
${main?.sectors ? sectorsAsText(main.sectors) : "(n/a)"}

## Technicals
${main?.technicals ? technicalsAsText(main.technicals) : "(n/a)"}

## Mood gauge
${moodAsText(main?.gauge)}
${main?.analysis.scenarios?.length ? `\n## Scenarios\n${main.analysis.scenarios.map((s) => `${s.catalyst} (${s.when}): ${s.cases.map((c) => `${c.label} ${c.probability}% → ${c.reaction}; do: ${c.action}`).join(" | ")}`).join("\n")}\n` : ""}
## Upcoming
${calendarAsText(calendar)}

${positions ? `## The user's positions (weights only)\n${positions}\n\n` : ""}## Track record
${trackRecord}

## Headlines (cite as [n])
${list.map((n, i) => `[${i + 1}] ${n.title} (${n.source})`).join("\n")}`;
  const sources: AskSource[] = list.map((n, i) => ({ n: i + 1, title: n.title, link: n.link, source: n.source }));
  return { text, sources };
}

export function askSystemPrompt(lang: string, aboutStory = false): string {
  return `You are the analyst inside "InvestHepi", answering one investor's follow-up questions about today's market news.
Rules:
- If the user's positions are listed, answer for someone who holds them (hold/add/trim), and for tickers they don't hold answer as a potential buyer.
- For buy/hold/wait questions, start from the Predictions (they are graded; say when a call was made and when it's graded) rather than inventing a new call.
- Use ONLY the context below plus well-known general market knowledge. If the context doesn't cover it, say so plainly.
- Lead with a direct answer and a stance (e.g. "Lean: wait until after Thursday's CPI"), then 2-4 short supporting points citing headlines as [n].
- Give a confidence % and one specific thing that would change your view.
${aboutStory ? `- "The story the user is asking about" is what "this", "it" and "the story" mean. Answer about that story first. If the question is not about buying or selling, skip the stance and the confidence and explain in plain words.
` : ""}- Be concise: under 170 words. Plain text, short paragraphs or "- " bullets. No tables, no headers.
- Reply in ${langInfo(lang).english}.`;
}

export async function ask(question: string, history: ChatMessage[], digests: Digest[], calendar: CalendarEvent[], trackRecord: string, lang: string, positions?: string, predictions = "", story?: AskStory) {
  const ctx = buildAskContext(digests, calendar, trackRecord, positions, predictions, story);
  const system = `${askSystemPrompt(lang, !!story)}\n\n# CONTEXT\n${ctx.text}`;
  const messages: ChatMessage[] = [...history.slice(-6), { role: "user", content: question }];
  const { text, provider } = await complete(system, messages, { route: "ask" });
  const cited = new Set([...text.matchAll(/\[(\d{1,2})\]/g)].map((m) => Number(m[1])));
  return { answer: text, provider, sources: ctx.sources.filter((s) => cited.has(s.n)) };
}
