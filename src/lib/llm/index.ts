/**
 * Provider chains per job ("route", see models.ts). Each model is skipped while it's cooling down
 * after a 429 or near its daily allowance; every call's token count is recorded. If every model in
 * the route fails, briefings fall back to the rule-based analysis (the caller decides whether to
 * show it or keep the last AI briefing).
 * LLM_PROVIDER=claude|groq|gemini|rules forces one provider family to the front.
 */
import { asideOf, storeDown } from "../store";
import { CLAUDE_MODEL, completeWithClaude } from "./claude";
import { completeWithCompat, estimateTokens, jsonWithCompat, tokenBudget, ProviderError, type CompatProvider } from "./openai-compat";
import { available, chainFor, recordRefusal, recordUsage, type ModelDef, type Route } from "./models";
import { extractJSON } from "./reply";

export type { Route } from "./models";

function forcedOrder<T extends { id: string }>(steps: T[]): T[] {
  const forced = process.env.LLM_PROVIDER?.toLowerCase();
  if (!forced) return steps;
  if (forced === "rules") return [];
  return [...steps].sort((a, b) => Number(b.id.startsWith(forced)) - Number(a.id.startsWith(forced)));
}

/** The models a job would ask, in order (the status page). */
export const providerIds = (route: Route = "shared"): string[] =>
  forcedOrder([...(process.env.ANTHROPIC_API_KEY ? [{ id: `claude:${CLAUDE_MODEL}` }] : []), ...chainFor(route).map((d) => ({ id: `${d.provider.id}:${d.provider.model}` }))]).map((s) => s.id);

/** Run one model step with budget checks and bookkeeping. Throws with a short reason on skip/failure. */
async function guarded<T>(def: ModelDef | undefined, route: Route, run: () => Promise<{ value: T; tokens: number }>): Promise<T> {
  // Redis refusing: no step runs, Claude included (it has no `def`, so `available()` alone would miss it);
  // locks are per instance then, so two instances could pay for the same work.
  // Except for the briefing that is kept outside the store (V_50, lib/spare.ts): it brings its own small allowance.
  const aside = asideOf();
  if (!aside && storeDown()) throw new Error("skipped (store unavailable, AI paused)");
  if (def) {
    const av = await available(def, route);
    if (!av.ok) throw new Error(`skipped (${av.why})`);
  }
  if (aside && !aside.mayAsk()) throw new Error("skipped (the allowance without a database is used up)");
  try {
    const { value, tokens } = await run();
    if (def) await recordUsage(def, route, tokens, true);
    return value;
  } catch (e) {
    if (def) {
      if (e instanceof ProviderError) await recordRefusal(def, e.status, e.retryAfterSec, e.body);
      // A reply that came back but was unusable still cost tokens.
      const spent = (e as { usage?: { tokens: number } }).usage?.tokens;
      if (spent) await recordUsage(def, route, spent, false);
    }
    throw e;
  }
}

export interface JsonJob<T> {
  /** Build the prompt; `maxHeadlines` shrinks it for providers with a request-size limit. */
  build: (maxHeadlines?: number) => { system: string; user: string };
  hint: string;
  parse: (raw: unknown) => T;
  maxTokens: number;
  /**
   * Optional: build a prompt whose input (system + hint + user) fits `limit` tokens, for providers with a
   * request-size limit, instead of shrinking `maxHeadlines` step by step (stories drop whole items).
   */
  fit?: (limit: number) => { system: string; user: string };
}

/**
 * A JSON job through a route's chain, with the same budget checks and bookkeeping as briefings. No
 * rule-based fallback: if every model fails, this throws (a prediction is then missed, not invented).
 */
export async function generateJSON<T>(route: Route, job: JsonJob<T>): Promise<{ value: T; provider: string; note?: string }> {
  const failures: string[] = [];
  const steps: { id: string; def?: ModelDef; provider?: CompatProvider; run: (p: { system: string; user: string }) => Promise<{ value: T; tokens: number }> }[] = [];
  if (process.env.ANTHROPIC_API_KEY) {
    steps.push({ id: `claude:${CLAUDE_MODEL}`, run: async (p) => ({ value: job.parse(extractJSON(await completeWithClaude(`${p.system}\n\n${job.hint}`, [{ role: "user", content: p.user }], job.maxTokens + 2000))), tokens: 0 }) });
  }
  for (const def of chainFor(route)) {
    const pr = def.provider;
    steps.push({
      id: `${pr.id}:${pr.model}`,
      def,
      provider: pr,
      run: async (p) => {
        const r = await jsonWithCompat(pr, p.system, p.user, job.hint, job.parse, job.maxTokens);
        return { value: r.value, tokens: r.usage.tokens };
      },
    });
  }
  for (const step of forcedOrder(steps)) {
    try {
      const budget = step.provider ? tokenBudget(step.provider) : undefined;
      let prompt = job.build();
      if (budget && job.fit) prompt = job.fit(budget * 0.94 - job.maxTokens);
      else if (budget) {
        const limit = budget * 0.94 - job.maxTokens;
        for (const n of [20, 14, 10, 6, 3]) {
          prompt = job.build(n);
          if (estimateTokens(prompt.system + job.hint + prompt.user) <= limit) break;
        }
      }
      const value = await guarded(step.def, route, () => step.run(prompt));
      return { value, provider: step.id, note: failures.length ? `Fell back after: ${failures.join("; ")}` : undefined };
    } catch (e) {
      failures.push(`${step.id}: ${(e as Error).message.slice(0, 200)}`);
    }
  }
  throw new Error(steps.length ? `All AI providers failed: ${failures.join("; ")}` : "NO_PROVIDER");
}

export type ChatMessage = { role: "user" | "assistant"; content: string };

export interface CompleteOptions {
  /** Which job this is (picks the model order). Default: Ask AI. */
  route?: Route;
  maxTokens?: number;
  /** Per-provider timeout, so a slow provider still leaves time for the next one (Vercel stops at 60 s). */
  timeoutMs?: number;
  /** Reject a reply (malformed, truncated) and move on to the next provider instead of failing. */
  accept?: (text: string) => boolean;
  /** Models to leave out of the route's chain (e.g. a Groq model that is out of tokens this minute). */
  skip?: string[];
}

/** Free-form text completion through a route's chain (no rule-based fallback). */
export async function complete(system: string, messages: ChatMessage[], opts: CompleteOptions = {}): Promise<{ text: string; provider: string }> {
  const route = opts.route ?? "ask";
  const failures: string[] = [];
  const chain: { id: string; def?: ModelDef; run: () => Promise<{ value: string; tokens: number }> }[] = [];
  if (process.env.ANTHROPIC_API_KEY) chain.push({ id: `claude:${CLAUDE_MODEL}`, run: async () => ({ value: await completeWithClaude(system, messages, opts.maxTokens), tokens: 0 }) });
  for (const def of chainFor(route)) {
    if (opts.skip?.includes(def.key)) continue;
    const p = def.provider;
    chain.push({
      id: `${p.id}:${p.model}`,
      def,
      run: async () => {
        const r = await completeWithCompat(p, system, messages, opts.maxTokens, opts.timeoutMs);
        if (opts.accept && !opts.accept(r.text)) throw Object.assign(new Error("reply rejected (malformed or cut off)"), { usage: r.usage });
        return { value: r.text, tokens: r.usage.tokens };
      },
    });
  }
  for (const step of forcedOrder(chain)) {
    try {
      return { text: await guarded(step.def, route, step.run), provider: step.id };
    } catch (e) {
      failures.push(`${step.id}: ${(e as Error).message.slice(0, 160)}`);
    }
  }
  throw new Error(chain.length ? `All AI providers failed: ${failures.join("; ")}` : "NO_PROVIDER");
}
