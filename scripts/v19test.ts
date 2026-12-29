/**
 * v19 regression tests. Each v19 fix adds its own part as `scripts/v19/<topic>.ts` (a standalone
 * script using node:assert, printing "<TOPIC> OK"); this suite runs every part in its own process, a few
 * at a time (scripts/pool.ts), so parts can be written in parallel without sharing state or editing this file.
 * `npx tsx scripts/v19test.ts quiz d5-explain` runs only those parts.
 * The longest part starts first, so that it does not run alone at the end.
 * A part that reads the clock calls pinClock from ../clock before importing src/.
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { runAll } from "./pool";

const dir = path.join(__dirname, "v19");
const only = process.argv.slice(2).map((a) => `${path.basename(a, ".ts")}.ts`);
const FIRST = ["redis-budget.ts"];
const all = readdirSync(dir).filter((f) => f.endsWith(".ts")).sort((a, b) => FIRST.indexOf(b) - FIRST.indexOf(a) || (a < b ? -1 : 1));
const unknown = only.filter((n) => !all.includes(n));
if (unknown.length) {
  console.error(`v19: no such part: ${unknown.join(", ")}`);
  process.exit(2);
}
const parts = only.length ? only : all;
if (!parts.length) {
  console.error("v19: no parts found in scripts/v19");
  process.exit(1);
}

void (async () => {
  let failed = 0;
  await runAll(parts.map((p) => path.join(dir, p)), 120_000, (r) => {
    process.stdout.write(r.out);
    // A part passes only if it exits 0 AND prints its "<TOPIC> OK" line, so a part that quits early can't pass.
    if (r.status !== 0 || !/\bOK\b/.test(r.out)) {
      failed++;
      console.error(`v19 part ${path.basename(r.file)} FAILED`);
    }
  });
  if (failed) process.exit(1);
  console.log(`V19 OK (${parts.length} parts)`);
})();
