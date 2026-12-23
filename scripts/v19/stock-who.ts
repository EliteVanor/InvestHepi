/**
 * V_39: which company a symbol is (stock/who.ts), the names search finds without Yahoo and Nasdaq, and headlines that name a
 * company whose code is also a word.
 */
import assert from "node:assert/strict";

process.env.VERCEL = "";
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.KV_REST_API_URL;
process.env.FINNHUB_API_KEY = "test-key";

const calls: string[] = [];
let world: "up" | "refuse" = "up";
const listed = Array.from({ length: 150 }, (_, i) => ({ code: `A${String(i).padStart(2, "0")}`, shortName: `Cong ty ${i}`, companyName: `Công ty ${i}`, floor: "HOSE", type: "STOCK" }));
listed.push({ code: "PNJ", shortName: "Vàng Phú Nhuận", companyName: "Công ty Cổ phần Vàng bạc Đá quý Phú Nhuận", floor: "HOSE", type: "STOCK" });
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
globalThis.fetch = (async (u: string | URL | Request) => {
  const url = String(u instanceof Request ? u.url : u);
  calls.push(url);
  if (url.includes("/industry_classification")) return json({ data: [{ industryCode: "5300", codeList: listed.map((l) => l.code).join(",") }] });
  if (url.includes("status:DELISTED")) return json({ data: [{ code: "FLC", shortName: "Tập đoàn FLC", floor: "UPCOM", delistedDate: "2025-12-31" }, ...Array.from({ length: 60 }, (_, i) => ({ code: `X${String(i).padStart(2, "0")}`, shortName: "x", floor: "HNX", delistedDate: "2020-01-01" }))] });
  if (url.includes("/v4/stocks")) return world === "refuse" ? json({}, 500) : json({ data: listed });
  if (url.includes("finnhub.io") && url.includes("profile2")) return world === "refuse" ? json({}, 429) : json(url.includes("symbol=KOSS") ? { name: "Koss Corp", exchange: "NASDAQ NMS - GLOBAL MARKET" } : {});
  return json({}, 503);
}) as typeof fetch;

async function main() {
  const { whoIs, clearWho } = await import("../../src/lib/stock/who");
  const { US_COMPANIES } = await import("../../src/lib/stock/us-companies");
  const { INDUSTRIES, WHAT, ICB, US_FUND } = await import("../../src/lib/stock/industries");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const { localSearch } = await import("../../src/lib/search");
  const { mentionsIn } = await import("../../src/lib/mentions");
  const { keeper } = await import("../../src/lib/day-parts");
  const yes = () => true;
  const now = Date.parse("2026-12-23T03:00:00Z");

  /* the table */
  assert.ok(US_COMPANIES.size > 700, `${US_COMPANIES.size} US companies`);
  for (const [s, c] of US_COMPANIES) {
    assert.ok(/^[A-Z]{1,5}(-[A-Z])?$/.test(s) && c.name.trim() && !/\\|\/$|\b(INC|CORP)\b/.test(c.name), `${s}: ${c.name}`);
    assert.ok(INDUSTRIES.includes(c.industry), `${s}: ${c.industry}`);
  }
  for (const { code } of LANGUAGES) for (const i of INDUSTRIES) assert.ok(WHAT[code][i]?.[0] && WHAT[code][i][1], `${code} ${i}`);
  assert.equal(Object.keys(ICB).length, 19);
  assert.equal(US_FUND.chips, "SMH");

  /* who */
  let r = await whoIs("NVDA", yes, now);
  assert.ok(r.kind === "ok" && r.who.name === "Nvidia" && r.who.industry === "chips" && r.who.cik === 1045810 && r.who.known);
  assert.equal(calls.length, 0, "a company of our table costs no request");
  assert.deepEqual(await whoIs("nvda", yes, now), { kind: "moved", to: "NVDA" });
  assert.deepEqual(await whoIs("PNJ", yes, now), { kind: "moved", to: "PNJ.VN" });
  r = await whoIs("PNJ.VN", yes, now);
  assert.ok(r.kind === "ok" && r.who.industry === "retail" && r.who.floor === "HOSE" && r.who.full?.startsWith("Công ty"));
  r = await whoIs("FLC.VN", yes, now);
  assert.ok(r.kind === "ok" && r.who.delisted === "2025-12-31" && !r.who.known, "a delisted company is a page, not a 404");
  assert.deepEqual(await whoIs("ZZZ.VN", yes, now), { kind: "gone" });
  for (const bad of ["../x", "^FOO", "ABCDEFG", "<script>", ""]) assert.deepEqual(await whoIs(bad, yes, now), { kind: "gone" }, bad);
  r = await whoIs("^GSPC", yes, now);
  assert.ok(r.kind === "ok" && r.who.kind === "market" && r.who.name === "S&P 500");
  r = await whoIs("SPY", yes, now);
  assert.ok(r.kind === "ok" && r.who.kind === "fund");

  /* the lookup, and who may start one */
  let n = calls.length;
  assert.deepEqual(await whoIs("KOSS", () => false, now), { kind: "unsure" }, "over the limit: no request, and no claim that it does not exist");
  assert.equal(calls.length, n);
  r = await whoIs("KOSS", yes, now);
  assert.ok(r.kind === "ok" && r.who.name === "Koss Corp" && r.who.floor === "Nasdaq" && !r.who.known);
  n = calls.length;
  await whoIs("KOSS", yes, now + 3600_000);
  assert.equal(calls.length, n, "kept for a day");
  assert.deepEqual(await whoIs("ZZZQ", yes, now), { kind: "gone" }, "Finnhub knows its symbols and not this one");
  n = calls.length;
  await whoIs("ZZZQ", yes, now + 60_000);
  assert.equal(calls.length, n, "a miss is kept too");

  /* a crowd walking through symbols */
  clearWho();
  await whoIs("PNJ.VN", yes, now);
  let started = 0;
  for (let i = 0; i < 60; i++) {
    const before = calls.length;
    await whoIs(`QQ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))}`, yes, now);
    if (calls.length > before) started++;
  }
  assert.ok(started <= 30, `${started} lookups in one minute`);

  /* sources refusing: never "no such company" */
  clearWho();
  world = "refuse";
  (await import("../../src/lib/vnlist")).resetVnList();
  assert.deepEqual(await whoIs("KOSS", yes, now + 7200_000), { kind: "unsure" }, "nobody could say");

  /* search without Yahoo and Nasdaq (production) */
  assert.equal(localSearch("gme")[0].symbol, "GME");
  assert.equal(localSearch("nvidia")[0].symbol, "NVDA");
  assert.equal(localSearch("coca")[0].symbol, "KO");
  assert.equal(localSearch("mcdonald")[0].symbol, "MCD");
  assert.ok(localSearch("estee")[0]?.symbol === "EL", "accents do not matter");
  assert.equal(localSearch("t")[0].symbol, "T", "the exact code first");
  assert.deepEqual(localSearch("zzzz"), []);

  /* headlines: a code that is also a word counts only when written as a code */
  assert.ok(!mentionsIn("Stocks fall on all fronts", "ALL") && !mentionsIn("STOCKS FALL ON ALL FRONTS", "ALL"));
  assert.ok(mentionsIn("Allstate (NYSE: ALL) raises prices", "ALL") && mentionsIn("Traders buy $ALL", "ALL"));
  assert.ok(!mentionsIn("TP HCM lập khu thương mại tự do", "HCM.VN") && mentionsIn("Cổ phiếu HCM tăng trần", "HCM.VN") && mentionsIn("Vì sao mã CEO giảm sàn", "CEO.VN"));
  assert.ok(!mentionsIn("Tỷ giá USD/VND tăng", "VND.VN") && !mentionsIn("CEO Nvidia đến Việt Nam", "CEO.VN"));
  assert.ok(!mentionsIn("Trump's trade deal", "T") && !mentionsIn("What next for X", "X") && mentionsIn("Ford (F) recalls cars", "F"));
  assert.ok(mentionsIn("PNJ báo lãi", "PNJ.VN") && !mentionsIn("pnjx", "PNJ.VN") && mentionsIn("Nvidia rises", "NVDA"));

  /* keeper: one read, the last good value, a bounded size */
  const k = keeper(2);
  let reads = 0;
  const get = (key: string, at: number, fail = false) => k.get(key, at, 1000, async () => (reads++, fail ? Promise.reject(new Error("x")) : `${key}${at}`));
  assert.equal(await get("a", 0), "a0");
  assert.equal(await get("a", 500), "a0");
  assert.equal(reads, 1);
  assert.equal(await get("a", 1500, true), "a0", "the last good value stands in");
  assert.equal(await get("a", 1500 + 61_000), "a62500", "and it is asked again after a minute");
  await get("b", 0);
  await get("c", 0);
  assert.equal(await get("a", 62_600), "a62600", "the oldest key went");
  console.log("STOCK WHO OK");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
