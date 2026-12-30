import Anthropic from "@anthropic-ai/sdk";

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

/** One answer as text: Ask AI, and the JSON jobs, which read it with `extractJSON`. */
export async function completeWithClaude(system: string, messages: { role: "user" | "assistant"; content: string }[], maxTokens = 2000): Promise<string> {
  const client = new Anthropic();
  const msg = await client.beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: maxTokens,
    system,
    messages,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (msg.stop_reason === "refusal") throw new Error("Claude declined the request");
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  if (!text) throw new Error("empty answer");
  return text;
}
