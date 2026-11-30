/**
 * Sector heatmap freshness (Nov 30 2026): before the US open the tiles showed Friday's moves with no
 * label, and a tile with no current quote showed the briefing's number as if live. Pins: live wins,
 * the briefing fallback is marked old, the card names the session when nothing trades, a failed poll
 * retries in 30 s, and the gauge's breadth follows the current sector moves.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

(async () => {
  const H = await import("../../src/lib/heatmap-view");
  const { computeMood } = await import("../../src/lib/mood");
  type CQ = import("../../src/lib/quote-view").CurrentQuote;
  const cq = (symbol: string, changePct: number, state: CQ["state"], session = "2026-11-30") => ({ symbol, changePct, state, session }) as unknown as CQ;
  const q = (symbol: string, changePct: number) => ({ symbol, changePct, price: 100, history: [] }) as any;

  /* live wins; missing live falls back to the briefing, marked old; sorted by move */
  const live = new Map([["SMH", cq("SMH", 6.5, "open")], ["XLK", cq("XLK", 4, "open")]]);
  const tiles = H.heatTiles(live, [q("SMH", -1.01), q("XLB", 2.07)]);
  assert.deepEqual(tiles, [
    { sym: "SMH", pct: 6.5, old: false },
    { sym: "XLK", pct: 4, old: false },
    { sym: "XLB", pct: 2.07, old: true },
  ]);

  /* the session label: shown before the open (Friday's moves), hidden while trading or after hours */
  const pre = new Map(H.SECTOR_SYMBOLS.map((s) => [s, cq(s, 1, "pre", "2026-11-27")] as const));
  assert.equal(H.heatSession(pre), "2026-11-27");
  assert.equal(H.heatSession(new Map([...pre, ["XLK", cq("XLK", 1, "open")]])), undefined);
  assert.equal(H.heatSession(new Map([...pre, ["XLK", cq("XLK", 1, "after")]])), undefined);
  assert.equal(H.heatSession(new Map()), undefined, "no live quotes yet: no label");

  /* the gauge: breadth's "today" share follows live moves; the 5-day share and other parts stay */
  const sectors = H.SECTOR_SYMBOLS.map((s, i) => q(s, i < 3 ? 1 : -1)); // 3/12 up in the briefing
  const g = computeMood({ spy: { price: 100, sma125: 100, rsi14: 50 } as any, sectors, macro: [], quotes: [] })!;
  const b0 = g.parts.find((p) => p.key === "breadth")!;
  assert.equal(b0.detail, "3/12 up");
  const allUp = new Map(H.SECTOR_SYMBOLS.map((s) => [s, cq(s, 2, "open")] as const));
  const g2 = H.liveMood(g, allUp)!;
  const b2 = g2.parts.find((p) => p.key === "breadth")!;
  assert.equal(b2.detail, "12/12 up");
  assert.ok(g2.score > g.score, `gauge rises with live breadth (${g.score} -> ${g2.score})`);
  assert.deepEqual(g2.parts.filter((p) => p.key !== "breadth"), g.parts.filter((p) => p.key !== "breadth"));
  /* an older stored gauge (no upToday/up5): derived from its detail and score */
  const legacy = { ...g, parts: g.parts.map((p) => (p.key === "breadth" ? { key: p.key, score: p.score, detail: p.detail } : p)) };
  assert.equal(H.liveMood(legacy, allUp)!.score, g2.score);
  /* too few live quotes: unchanged */
  assert.equal(H.liveMood(g, new Map([["XLK", cq("XLK", 2, "open")]])), g);

  /* the poll hook retries a failed request after 30 s instead of waiting for the next 2-5 min step */
  const src = readFileSync("src/components/live.tsx", "utf8");
  assert.match(src, /RETRY_MS = 30_000/);

  console.log("HEATMAP-LIVE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
