/**
 * V_56: Vietnamese prices from their three sources: how each answer is read (units, rows without trading, broken bars), who is asked next when one
 * is silent, and that a watchlist asks for six shares at a time. Also: a price snapshot is reused, for a shorter time when it holds an old price.
 */
process.env.VERCEL = "1";
import assert from "node:assert/strict";
import { pinClock } from "../clock";

pinClock("2026-12-16T03:30:00Z"); // Wednesday, 10:30 in Hanoi
const asked: string[] = [];
let answer: (url: string, body: { symbols?: string[] }) => unknown = () => null;
let busy = 0;
let most = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  asked.push(url);
  most = Math.max(most, ++busy);
  await new Promise((r) => setTimeout(r, 2));
  busy--;
  const a = answer(url, init?.body ? JSON.parse(String(init.body)) : {});
  return a ? Response.json(a) : new Response("no", { status: 500 });
}) as typeof fetch;
const ts = (iso: string) => Date.parse(iso) / 1000;

(async () => {
  const V = await import("../../src/lib/vnmarket");
  const { currentQuotes, clearQuoteCaches } = await import("../../src/lib/quote");
  const { clearPriceCaches } = await import("../../src/lib/chart");

  /* Vietcap: full dong, times as text, any order; a missing open, high or low is the close; a bar without a close is none */
  assert.deepEqual(V.parseVietcap([{ t: ["200", "100", "300"], o: [71000, null, 1], h: [72000, 70500, 1], l: [70000, 0, 1], c: [71500, 70000, null], v: [10, null, 5] }]), [
    { t: 100, o: 70000, h: 70500, l: 70000, c: 70000, v: 0 },
    { t: 200, o: 71000, h: 72000, l: 70000, c: 71500, v: 10 },
  ]);
  for (const x of [null, {}, [], [null], [{}]]) assert.deepEqual(V.parseVietcap(x), []);

  /* VNDirect: thousands of dong for a share, points for an index; the adjusted price first; a day without trading is no day */
  const rows = V.parseVndirect({ data: [
    { code: "FPT", date: "2026-12-16", open: 0, high: 0, low: 0, close: 71.5, nmVolume: 0 },
    { code: "fpt", date: "2026-12-15", open: 70, high: 72, low: 69, close: 71, adOpen: 35, adHigh: 36, adLow: 34.5, adClose: 35.5, nmVolume: 9 },
    { code: "FPT", date: "2026-12-14", close: 70, nmVolume: 8 },
  ] }, false).get("FPT")!;
  assert.deepEqual(rows, [
    { t: ts("2026-12-14T07:45:00Z"), o: 70000, h: 70000, l: 70000, c: 70000, v: 8 },
    { t: ts("2026-12-15T07:45:00Z"), o: 35000, h: 36000, l: 34500, c: 35500, v: 9 },
  ]);
  assert.equal(V.parseVndirect({ data: [{ code: "VNINDEX", date: "2026-12-15", close: 1700.5, accumulatedVol: 1 }] }, true).get("VNINDEX")![0].c, 1700.5);
  assert.equal(V.parseVndirect(null, true).size, 0);

  /* one after the other; one bar alone is no answer, because it has no day before */
  const two = { t: [ts("2026-12-14T07:45:00Z"), ts("2026-12-15T07:45:00Z")], o: [70, 71], h: [70, 71], l: [70, 71], c: [70, 71], v: [1, 1] };
  const alone = { t: two.t.slice(1), o: [71], h: [71], l: [71], c: [71], v: [1] };
  const vnd = (codes: string[]) => ({ data: codes.flatMap((code) => [{ code, date: "2026-12-15", close: 71, nmVolume: 1 }, { code, date: "2026-12-14", close: 70, nmVolume: 1 }]) });
  answer = (u) => (u.includes("entrade") ? two : null);
  assert.deepEqual([(await V.vnDaily("FPT.VN", 5)).source, asked.length], ["dnse", 1]);
  answer = (u) => (u.includes("entrade") ? alone : u.includes("vietcap") ? [{ ...two, c: [70000, 71000] }] : null);
  assert.equal((await V.vnDaily("FPT.VN", 5)).source, "vietcap");
  answer = (u) => (u.includes("entrade") ? alone : u.includes("vietcap") ? [alone] : vnd(["FPT"]));
  const third = await V.vnDaily("FPT.VN", 1);
  assert.deepEqual([third.source, third.bars.map((b) => b.c)], ["vndirect", [71000]]);
  const asksFrom = (days: number, codes: string[]) => (asked.length = 0, V.vndirectDaily(codes, days).then(() => decodeURIComponent(asked[0]).match(/date:gte:([\d-]+)&size=(\d+)/)!.slice(1)));
  assert.deepEqual([await asksFrom(100, ["FPT.VN"]), await asksFrom(100, ["FPT.VN", "VCB.VN"])], [["2026-07-24", "116"], ["2026-07-24", "232"]], "100 sessions are about 145 days, with a row to spare for each share");
  asked.length = 0;
  const bodies: { to: number; countBack: number }[] = [];
  const was = answer;
  answer = (u, b) => (u.includes("vietcap") && bodies.push(b as never), was(u, b));
  await V.vietcapBars("FPT.VN", "ONE_DAY", 5).catch(() => null);
  assert.deepEqual([bodies[0].countBack, bodies[0].to - Math.floor(Date.now() / 1000) >= 3590], [5, true], "up to now and an hour more, so that the last bar is there");
  answer = () => null;
  await assert.rejects(V.vnDaily("FPT.VN", 5), / · .* · /, "says what each of the three answered");

  /* the current price of a watchlist while the minute sources are silent: the last finished day, six shares at a time (two requests each) */
  const list = ["FPT", "VCB", "HPG", "MWG", "VNM", "VIC", "VHM", "BID", "CTG", "PNJ", "ONE"];
  asked.length = most = 0;
  answer = (u) => (u.includes("vndirect") ? { data: [...vnd(list.slice(0, -1)).data, { code: "ONE", date: "2026-12-15", close: 5, nmVolume: 1 }] } : null);
  const got = await currentQuotes(list.map((c) => `${c}.VN`));
  assert.deepEqual(got.map((q) => q.symbol), list.slice(0, -1).map((c) => `${c}.VN`), "in the order asked, and none for a share with a single day");
  assert.ok(got.every((q) => q.price === 71000 && q.prevClose === 70000 && q.session === "2026-12-15" && !q.intraday && q.currency === "VND"));
  assert.ok(most <= 14, `${most} at once`);
  const before = asked.length;
  await currentQuotes(["FPT.VN"]);
  assert.equal(asked.length, before, "read again within 25 seconds: from memory");

  /* the minute source answers: this morning's price against yesterday's close, and nobody else is asked */
  clearQuoteCaches();
  clearPriceCaches();
  asked.length = 0;
  const morning = ["02:15", "02:16", "03:29"].map((t) => ts(`2026-12-16T${t}:00Z`));
  answer = (u) => (u.includes("entrade") ? (u.includes("resolution=1D") ? two : { t: morning, o: [71, 72, 73], h: [71, 72, 73], l: [71, 72, 73], c: [71, 72, 73], v: [1, 1, 1] }) : null);
  const [live] = await currentQuotes(["FPT.VN"]);
  assert.deepEqual([live.price, live.prevClose, live.session, live.intraday, live.stale, live.source, asked.length], [73000, 71000, "2026-12-16", true, false, "dnse", 2]);

  /* a snapshot of prices is reused, and one with an old price in it for a minute only */
  const { marketTtl } = await import("../../src/lib/market-data");
  const none = { quotes: [], macro: [], sectors: [] };
  const old = [{ stale: true }] as unknown as Parameters<typeof marketTtl>[0]["quotes"];
  assert.deepEqual([none, { ...none, quotes: old }, { ...none, macro: old }, { ...none, sectors: old }].map(marketTtl), [600_000, 60_000, 60_000, 60_000]);
  clearQuoteCaches();
  clearPriceCaches();
  console.log("VN PRICES OK");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
