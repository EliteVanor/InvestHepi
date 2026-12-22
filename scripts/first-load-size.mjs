/**
 * After `next build`: what the front page downloads before it works, gzipped, against the limit. The number is the
 * "First Load JS" the build prints. Run by ci, so creeping over the limit fails there and not on a slow phone.
 */
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const LIMIT_KB = 175;
const { pages } = JSON.parse(readFileSync(".next/app-build-manifest.json", "utf8"));
const files = pages["/page"].filter((f) => f.endsWith(".js"));
if (!files.length) throw new Error("no files for the front page in the build manifest");
const kb = files.reduce((s, f) => s + gzipSync(readFileSync(`.next/${f}`)).length, 0) / 1000;
console.log(`first load ${kb.toFixed(1)} kB of ${LIMIT_KB}`);
if (kb >= LIMIT_KB) {
  console.error("Too heavy: move something behind onDemand (src/components/on-demand.tsx).");
  process.exit(1);
}
