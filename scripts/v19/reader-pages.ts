/** V_34: the pages around the news: install steps per phone, words in every language, and what a second language shows. */
import assert from "node:assert/strict";
import { DEVICES, deviceOf, INSTALL } from "../../src/lib/install-words";
import { LANGUAGES } from "../../src/lib/languages";
import { PAGE_WORDS } from "../../src/lib/stories/page-words";
import { LEARN } from "../../src/lib/terms/words";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36";
assert.deepEqual(
  [`${IPHONE} Version/19.0 Mobile/15E148 Safari/604.1`, ANDROID, `${IPHONE} Mobile/15E148 Zalo iOS/601`, `${ANDROID} Zalo android/12100`, `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/540.0]`, `${IPHONE} Mobile/15E148 Safari Line/15.1`, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0 Safari/537.36", ""].map(deviceOf),
  ["iphone", "android", "inapp", "inapp", "inapp", "inapp", "computer", "computer"],
  "an app's own browser can't install, whatever the phone",
);

/** Every text of a language's set, in one order, so sets can be compared. */
const leaves = (x: unknown, at = ""): [string, string][] => (typeof x === "string" ? [[at, x]] : Object.entries(x as object).flatMap(([k, v]) => leaves(v, `${at}.${k}`)));
for (const [name, set] of Object.entries({ INSTALL, PAGE_WORDS, LEARN } as Record<string, Record<string, unknown>>)) {
  assert.deepEqual(Object.keys(set).sort(), LANGUAGES.map((l) => l.code).sort(), name);
  const en = leaves(set.en);
  for (const { code } of LANGUAGES) {
    const mine = leaves(set[code]);
    assert.deepEqual(mine.map(([k]) => k), en.map(([k]) => k), `${name} ${code}: the same texts`);
    for (const [i, [k, v]] of mine.entries()) {
      assert.ok(v.trim(), `${name} ${code}${k}`);
      assert.ok(!v.includes("—"), `${name} ${code}${k}: no long dash`);
      assert.deepEqual(v.match(/\{[a-z]+\}/g), en[i][1].match(/\{[a-z]+\}/g), `${name} ${code}${k}: placeholders`);
      if (code !== "en" && v.length > 30) assert.notEqual(v, en[i][1], `${name} ${code}${k}: still in English`);
    }
  }
}
assert.equal(DEVICES.length, 4);
console.log("READER PAGES OK");
