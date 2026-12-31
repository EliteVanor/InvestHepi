/** What is made of a model's reply, whatever it was asked for: the JSON in it, text that says nothing, and the word it uses for a direction. */
import type { Direction } from "../types";

/** Pull the first JSON object out of a model reply (handles ```json fences and stray prose). */
export function extractJSON(s: string): unknown {
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : s;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("no JSON object in model reply");
  return JSON.parse(body.slice(start, end + 1));
}

const PLACEHOLDER = /^(n\/?a|none|null|nil|undefined|tbd|unknown|no data|not available|not applicable|[-\u2013\u2014.\u2026?_*\s]*)$/i;
/** The text, or nothing when it is blank or a placeholder like "N/A": a card or a briefing must not be made of that. */
export const saidText = (v: unknown): string => (v == null || PLACEHOLDER.test(String(v).trim()) ? "" : String(v));

/** "Up", "upward" and "bullish" are up. */
export function directionOf(v: unknown): Direction {
  const s = String(v ?? "").trim().toLowerCase();
  return s.startsWith("up") || s === "bullish" ? "up" : s.startsWith("down") || s === "bearish" ? "down" : "flat";
}
