/** V_41: facts that were copied from file to file have one home now; a second copy fails here. And the two dead ends have words in every language. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DEAD_END } from "../../src/lib/dead-end-words";
import { LANGUAGES } from "../../src/lib/languages";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => [f.replace(/\\/g, "/"), readFileSync(`src/${f}`, "utf8")] as const);
const HOMES: [string, RegExp][] = [
  ["lib/dates.ts", /const \w+ = "America\/New_York"/],
  ["lib/dates.ts", /const \w+ = "Asia\/Ho_Chi_Minh"/],
  ["lib/dates.ts", /hhmm\.slice\(3, 5\)/],
  ["lib/dates.ts", /const DAY_MS =/],
  ["lib/vndirect.ts", /api-finfo\.vndirect\.com\.vn\/v4/],
  ["lib/nasdaq.ts", /https:\/\/api\.nasdaq\.com/],
  ["lib/symbols.ts", /\[A-Z0-9\.\^=\\-\]\{1,12\}/],
  ["lib/types.ts", /\["world", "us", "vn"\]/],
  ["lib/escape-html.ts", /replace\(\/<\/g, "&lt;"\)\.replace\(\/>\/g, "&gt;"\)\.replace\(\/"\/g/],
  ["lib/ls-shape.ts", /const lsTry =/],
  ["lib/source-names.ts", /vietcap: "Vietcap"/],
  ["lib/user-agent.ts", /news-reader\//],
];
for (const [home, re] of HOMES) assert.deepEqual(files.filter(([, s]) => re.test(s)).map(([f]) => f), [home], String(re));

const langs = LANGUAGES.map((l) => l.code);
assert.deepEqual(Object.keys(DEAD_END).sort(), [...langs].sort());
for (const l of langs) for (const [k, v] of Object.entries(DEAD_END[l])) assert.ok(v.trim() && (l === "en" || v !== DEAD_END.en[k as "gone"]), `${l} ${k}`);
console.log("ONE-HOME OK");
