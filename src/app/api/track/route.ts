import { readsRefused } from "@/lib/store";
import { gate } from "@/lib/users";
import { currentCallsKey } from "@/lib/interests";
import { WORLD_MARKETS } from "@/lib/markets";
import { SHARED_CALLS, callsInMarket, computeStats, loadCalls } from "@/lib/track";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return gate(req, {}, async () => {
    const p = new URL(req.url).searchParams;
    // ?section=world|us|vn → that shared section's calls; otherwise the caller's own interest set.
    const asked = p.get("section");
    if (asked && !Object.prototype.hasOwnProperty.call(SHARED_CALLS, asked) && asked !== "interests") return Response.json({ error: "bad section" }, { status: 400 });
    const section = (asked === "interests" ? null : asked) as keyof typeof SHARED_CALLS | null;
    const key = section ? SHARED_CALLS[section] : await currentCallsKey();
    // ?market=jp|cn|eu|wus|oil|gold (World only) narrows to one World market's calls.
    const market = p.get("market");
    if (market && (section !== "world" || !Object.prototype.hasOwnProperty.call(WORLD_MARKETS, market))) return Response.json({ error: "bad market" }, { status: 400 });
    const all = await loadCalls(key);
    const down = !all.length && readsRefused();
    const calls = market ? callsInMarket(all, market as keyof typeof WORLD_MARKETS) : all;
    if (new URL(req.url).searchParams.get("format") === "csv") {
      if (down) return Response.json({ error: "The record cannot be read right now" }, { status: 503 });
      const head = "session,horizon,phase,ticker,interest,direction,action,confidence,provider,base_close,outcome_close,return_pct,correct,made_at,base_chg,no_result,provisional,closed,graded_on,expired";
      const rows = calls.map((c) =>
        [c.date, c.id.endsWith(":w") ? "week" : "day", c.phase ?? (c.id.endsWith(":m") ? "mid" : "pre"), c.ticker, `"${c.interest.replace(/"/g, '""')}"`, c.direction, c.action, c.confidence, c.provider, c.baseClose ?? "", c.outcomeClose ?? "", c.returnPct?.toFixed(3) ?? "", c.correct ?? "", c.madeAt, c.baseChg ?? "", c.noResult ? "true" : "", c.provisional ?? "", c.closed ? "true" : "", c.gradedOn ?? c.endDate ?? "", c.expired ? "true" : ""].join(","),
      );
      return new Response([head, ...rows].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="investhepi-calls${section && SHARED_CALLS[section] ? `-${section}` : ""}.csv"` } });
    }
    const ticker = new URL(req.url).searchParams.get("ticker")?.toUpperCase();
    if (ticker) return Response.json({ calls: calls.filter((c) => c.ticker === ticker).slice(-150) });
    return Response.json({ ...computeStats(calls), ...(down ? { down } : {}) });
  });
}
