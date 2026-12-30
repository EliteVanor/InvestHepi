/** Every UI language must translate every key, and placeholders must survive translation. */
import assert from "node:assert/strict";
import { makeT, missingKeys } from "../src/lib/i18n";
import { en } from "../src/lib/i18n/en";
import { enMore } from "../src/lib/i18n/en-more";
import { LANGUAGES } from "../src/lib/languages";

const missing = Object.entries(missingKeys()).filter(([, keys]) => keys.length);
assert.deepEqual(missing, [], `missing translations: ${JSON.stringify(missing)}`);
/** The {places} of a text, in a fixed order. V_63: every key, not the four that were looked at before. */
const places = (s: string) => [...new Set(s.match(/\{\w+\}/g))].sort().join(" ");
const english = makeT("en");
const keys = Object.keys({ ...en, ...enMore }) as (keyof typeof en | keyof typeof enMore)[];
const uneven: string[] = [];
for (const l of LANGUAGES) {
  const t = makeT(l.code);
  for (const key of keys) if (places(t(key)) !== places(english(key))) uneven.push(`${l.code} ${key}: ${places(t(key))} | en: ${places(english(key))}`);
  assert.ok(!/[{}]/.test(t("mkt.opensIn", { t: "1h" })), `${l.code}: a place is filled in`);
}
assert.deepEqual(uneven, []);
console.log(`I18N OK (${LANGUAGES.length} languages)`);
