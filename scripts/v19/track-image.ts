/** V_34: the track record as a picture: only public sections, one kind of call, and never a rate without its sample and baseline. */
import assert from "node:assert/strict";
import { promises as fs, readFileSync } from "fs";
import React from "react";

process.env.VERCEL = "1";
delete process.env.APP_PASSWORD;
(globalThis as { React?: unknown }).React = React;

(async () => {
  await fs.rm(process.env.STORE_DIR || "/tmp/invest-helper", { recursive: true, force: true });
  const store = await import("../../src/lib/store");
  const { SHARED_CALLS } = await import("../../src/lib/track");
  const { GET } = await import("../../src/app/api/track/image/route");
  const get = (qs: string) => GET(new Request(`http://x/api/track/image?${qs}`));
  for (const bad of ["", "section=interests&view=pre", "section=world", "section=world&view=all", "section=nope&view=pre"]) assert.equal((await get(bad)).status, 400, bad);
  assert.equal((await get("section=vn&view=pre&lang=vi")).status, 404, "nothing graded: no picture of nothing");
  const day = (i: number) => new Date(Date.UTC(2026, 10, 2 + i)).toISOString().slice(0, 10);
  await store.setJSON(SHARED_CALLS.vn, Array.from({ length: 12 }, (_, i) => ({ id: `${day(i)}:FPT.VN`, date: day(i), madeAt: `${day(i)}T01:00:00Z`, ticker: "FPT.VN", interest: "Tech", direction: "up", action: "BUY", confidence: 60, provider: "x", returnPct: i % 3 ? 1.2 : -1.1, correct: i % 3 > 0, gradedAt: `${day(i)}T09:00:00Z` })));
  const png = await get("section=vn&view=pre&lang=en");
  assert.equal(png.status, 200);
  assert.equal(png.headers.get("content-type"), "image/png");
  assert.ok((await png.arrayBuffer()).byteLength > 5000);
  assert.equal((await get("section=vn&view=week&lang=en")).status, 404);
  const src = readFileSync("src/app/api/track/image/route.tsx", "utf8");
  for (const must of ["track.dirRateDays", "track.likely", "track.alwaysUp", "track.early"]) assert.ok(src.includes(must), `the picture says ${must}`);
  process.env.APP_PASSWORD = "x";
  assert.equal((await get("section=vn&view=pre")).status, 400, "a password app publishes nothing");
  console.log("TRACK IMAGE OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
