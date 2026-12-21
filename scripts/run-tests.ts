/**
 * Runs every offline suite, a few at a time (each has its own store directory; scripts/pool.ts), keeps
 * going when one fails, prints a summary and exits non-zero if any failed. `v19test` runs its own parts
 * in parallel, so it goes last, alone. TEST_JOBS=1 runs everything one after another.
 * This list is the one place suites are registered: add a new suite here.
 * `npm test`, or `npx tsx scripts/run-tests.ts v18test selftest` to run only some.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { runAll, type Ran } from "./pool";

const SUITES = [
  "i18ntest",
  "selftest",
  "llmtest",
  "v3test",
  "v4test",
  "v4btest",
  "v5test",
  "vntest",
  "searchtest",
  "securitytest",
  "v9test",
  "budgettest",
  "v10test",
  "v13test",
  "v14test",
  "v15test",
  "v16test",
  "v17test",
  "v18test",
  "v19test",
];

const dir = __dirname;
// A suite that hangs (an unmocked fetch, a pending timer) fails after this instead of blocking CI.
const SUITE_TIMEOUT_MS = 120_000;

async function main() {
  // A suite file that isn't in the list would never run in CI: fail loudly.
  const unlisted = readdirSync(dir)
    .filter((f) => /test\.ts$/.test(f))
    .map((f) => f.replace(/\.ts$/, ""))
    .filter((n) => !SUITES.includes(n));
  const listedMissing = SUITES.filter((n) => !existsSync(path.join(dir, `${n}.ts`)));
  if (unlisted.length || listedMissing.length) {
    console.error(`Suite list out of date: not listed [${unlisted.join(", ")}], missing files [${listedMissing.join(", ")}]`);
    process.exit(2);
  }

  const only = process.argv.slice(2).map((a) => a.replace(/^scripts\//, "").replace(/\.ts$/, ""));
  const unknown = only.filter((n) => !SUITES.includes(n));
  if (unknown.length) {
    console.error(`Unknown suite: ${unknown.join(", ")}`);
    process.exit(2);
  }
  const todo = only.length ? SUITES.filter((n) => only.includes(n)) : SUITES;

  const nameOf = (r: Ran) => path.basename(r.file, ".ts");
  const show = (r: Ran) => {
    process.stdout.write(r.out);
    if (r.status !== 0) console.error(`\n>>> ${nameOf(r)} FAILED (${r.signal ?? `exit ${r.status}`})\n`);
  };
  const file = (n: string) => path.join(dir, `${n}.ts`);
  const ran = [
    ...(await runAll(todo.filter((n) => n !== "v19test").map(file), SUITE_TIMEOUT_MS, show)),
    ...(await runAll(todo.filter((n) => n === "v19test").map(file), SUITE_TIMEOUT_MS, show)),
  ];
  const results = ran.map((r) => ({ name: nameOf(r), ok: r.status === 0, secs: r.secs }));

  console.log("\nSuite summary");
  for (const r of results) console.log(`  ${r.ok ? "ok  " : "FAIL"} ${r.name} (${r.secs.toFixed(1)}s)`);
  const failed = results.filter((r) => !r.ok);
  console.log(failed.length ? `\n${failed.length} of ${results.length} suites failed: ${failed.map((f) => f.name).join(", ")}` : `\nAll ${results.length} suites passed`);
  process.exit(failed.length ? 1 : 0);
}

void main();
