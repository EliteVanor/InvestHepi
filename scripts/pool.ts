/**
 * Test helper: run node processes a few at a time and collect their output. Every run gets its own fresh
 * STORE_DIR (removed afterwards), so runs never share state, and no network (no-net.cjs). Not a suite.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";

export interface Ran { file: string; status: number | null; signal: string | null; out: string; secs: number }

/** At most one per core, so a suite with a real timer isn't starved. TEST_JOBS=1 runs one at a time. */
export const JOBS = Math.max(1, Number(process.env.TEST_JOBS) || Math.min(4, availableParallelism()));

function runOne(file: string, timeoutMs: number): Promise<Ran> {
  const t0 = Date.now();
  const store = mkdtempSync(path.join(tmpdir(), "ih-store-"));
  return new Promise((done) => {
    const p = spawn(process.execPath, ["--require", path.join(__dirname, "no-net.cjs"), "--import", "tsx", file], { env: { ...process.env, STORE_DIR: store }, timeout: timeoutMs });
    const chunks: Buffer[] = [];
    p.stdout.on("data", (b) => chunks.push(b));
    p.stderr.on("data", (b) => chunks.push(b));
    const end = (status: number | null, signal: string | null) => {
      rmSync(store, { recursive: true, force: true });
      done({ file, status, signal, out: Buffer.concat(chunks).toString("utf8"), secs: (Date.now() - t0) / 1000 });
    };
    p.on("error", (e) => (chunks.push(Buffer.from(String(e))), end(1, null)));
    p.on("close", end);
  });
}

/** Run every file, `JOBS` at a time; `onDone` gets each result as it finishes. Results keep the files' order. */
export async function runAll(files: string[], timeoutMs: number, onDone: (r: Ran) => void): Promise<Ran[]> {
  const results: Ran[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(JOBS, files.length) }, async () => {
      while (next < files.length) {
        const i = next++;
        results[i] = await runOne(files[i], timeoutMs);
        onDone(results[i]);
      }
    }),
  );
  return results;
}
