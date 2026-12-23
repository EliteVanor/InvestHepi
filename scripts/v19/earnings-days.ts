/** V_41: one symbol without an earnings answer never costs the others theirs, and with our own key nobody asks Nasdaq. */
import assert from "node:assert/strict";
import { buildCalendar } from "../../src/lib/calendar";
import { clearFinnhub, finnhubNextEarnings } from "../../src/lib/finnhub";

process.env.FINNHUB_API_KEY = "test";
const asked: string[] = [];
globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input);
  asked.push(url);
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
  if (!url.includes("finnhub.io")) return json({}, 403);
  const s = new URL(url).searchParams.get("symbol");
  if (s === "NVDA") return json({ earningsCalendar: [{ date: "2027-01-06", hour: "amc", symbol: "NVDA", epsEstimate: 1.234 }] });
  if (s === "BRK.B") return json({ earningsCalendar: [{ date: "2027-01-05", hour: "bmo", symbol: "BRK.B", epsEstimate: null }] });
  if (s === "SPY") return json({ earningsCalendar: [] });
  return json({ error: "no access" }, 403);
}) as typeof fetch;

const now = new Date("2026-12-23T15:00:00Z");
const with_ = (...tickers: string[]) => [{ id: "x", name: "x", tickers, keywords: [] }] as unknown as Parameters<typeof buildCalendar>[0];
async function main() {
  const c = await buildCalendar(with_("^GSPC", "NVDA", "PNJ.VN", "BRK-B", "SPY", "AAPL"), now);
  const days = c.events.filter((e) => e.kind === "earnings");
  assert.deepEqual(days.map((e) => [e.date, e.ticker, e.time, e.title]), [
    ["2027-01-05", "BRK-B", "before open", "BRK-B earnings"],
    ["2027-01-06", "NVDA", "after close", "NVDA earnings (EPS est. 1.23)"],
  ]);
  assert.ok(c.notes.includes("Earnings dates unavailable for AAPL."), c.notes.join());
  assert.ok(c.gaps, "asked again sooner");
  assert.ok(!asked.some((u) => u.includes("nasdaq")), "Nasdaq is not asked");
  assert.ok(!asked.some((u) => /GSPC|PNJ/.test(u)), "no question about an index or a Vietnamese share");

  clearFinnhub();
  const none = await buildCalendar(with_("^GSPC", "^DJI"), now);
  assert.ok(!none.gaps && !none.notes.some((n) => n.startsWith("Earnings")), "nothing to ask is nothing missing");
  assert.deepEqual(await finnhubNextEarnings("NVDA", "2026-12-23"), { date: "2027-01-06", hour: "amc", estimate: 1.234 });
  assert.equal(await finnhubNextEarnings("SPY", "2026-12-23"), "none");
  console.log("EARNINGS-DAYS OK");
}
void main();
