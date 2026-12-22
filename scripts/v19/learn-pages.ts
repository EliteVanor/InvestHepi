/** V_34: the AI's words on the glossary pages: who gets listed, in which language, and what a refusing store does. */
import assert from "node:assert/strict";
import { promises as fs } from "fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { TermId } from "../../src/lib/terms/ids";

process.env.VERCEL = "1";
delete process.env.APP_PASSWORD;
(globalThis as { React?: unknown }).React = React;

(async () => {
  await fs.rm(process.env.STORE_DIR || "/tmp/invest-helper", { recursive: true, force: true });
  const store = await import("../../src/lib/store");
  const C = await import("../../src/lib/stories/concepts");
  const P = await import("../../src/lib/terms/page");
  const at = new Date("2026-12-22T05:00:00Z");
  const put = (slug: string, term: string, lang = "en") => store.setJSON(C.conceptKey(slug), { slug, term, plain: `${term} means this.`, lang, writtenAt: "" });
  const slugs = async (lang: string) => (P.resetLearnPages(), (await P.aiConcepts(lang)).list.map((c) => [c.slug, c.lang]));

  assert.deepEqual(await slugs("en"), [], "nothing written yet");
  await put("opec", "OPEC");
  await put("carry-trade", "Carry trade");
  await put("tariffs", "Tariffs");
  await put("block-trade", "Block trade");
  await store.setJSON(C.conceptTrKey("opec", "vi"), { slug: "opec", term: "OPEC (vi)", plain: "Nhóm nước.", lang: "vi", writtenAt: "" });
  assert.deepEqual(await C.writeConcepts(["OPEC", "Tariffs"], "en", "shared", at), ["opec", "tariffs"]);
  assert.deepEqual(await C.writeConcepts(["Carry trade", "OPEC"], "en", "shared", at), ["carry-trade", "opec"]);
  await C.writeConcepts(["Block trade"], "en", "shared", at, false);
  assert.deepEqual(await store.getJSON(C.CONCEPTS_ALL), ["carry-trade", "opec", "tariffs"], "newest first, once each; a word from someone's own interests is not listed");
  assert.deepEqual(await slugs("en"), [["carry-trade", "en"], ["opec", "en"]], "tariffs is built in");
  assert.deepEqual(await slugs("vi"), [["carry-trade", "en"], ["opec", "vi"]], "translated where a translation is stored, never by asking AI");
  await store.setJSON(C.CONCEPTS_ALL, Array.from({ length: C.CONCEPTS_ALL_MAX }, (_, i) => `old-${i}`));
  await C.writeConcepts(["OPEC"], "en", "shared", at);
  const all = (await store.getJSON<string[]>(C.CONCEPTS_ALL))!;
  assert.deepEqual([all.length, all[0]], [C.CONCEPTS_ALL_MAX, "opec"], "the list stops growing");
  assert.deepEqual(await slugs("en"), [["opec", "en"]], "a slug without a card is left out");
  process.env.APP_PASSWORD = "x";
  assert.deepEqual(await slugs("en"), [], "a password app publishes nothing of its store");
  delete process.env.APP_PASSWORD;

  // The search of the list.
  const { searchWords } = await import("../../src/components/learn");
  const { TERMS } = await import("../../src/lib/terms/all");
  const { TERM_IDS } = await import("../../src/lib/terms/ids");
  const { foldSearch } = await import("../../src/lib/terms/match");
  const groups = (lang: "vi" | "ja" | "fr" | "de" | "ko") => [{ id: "g", title: "", words: TERM_IDS.map((id) => ({ slug: id, name: TERMS[lang].terms[id].name, plain: "", find: [TERMS[lang].terms[id].name, ...TERMS[lang].terms[id].forms, TERMS.en.terms[id].name, ...TERMS.en.terms[id].forms].map(foldSearch).join("|") })) }];
  const first = (lang: "vi" | "ja" | "fr" | "de" | "ko", q: string) => searchWords(groups(lang), q)[0]?.slug;
  assert.equal(first("vi", "lai suat"), "interest-rate", "no accents needed");
  assert.equal(first("vi", "co tuc"), "dividend");
  assert.equal(first("vi", "bond yield"), "bond-yield", "the English word finds it too");
  assert.equal(first("ja", "債券利回り"), "bond-yield");
  assert.equal(first("ja", "利回り"), "bond-yield", "the word itself before longer words that start with it");
  assert.equal(first("fr", "interets composes"), "compound-growth");
  assert.equal(first("de", "zolle"), "tariff");
  assert.equal(first("ko", "금리"), "interest-rate");
  assert.deepEqual([searchWords(groups("vi"), "  "), searchWords(groups("vi"), "zzzz")], [[], []]);

  // A text on a server page: its words are links, once each, in the reader's language.
  const { LinkedText } = await import("../../src/components/linked-text");
  const html = renderToStaticMarkup(React.createElement(LinkedText, { text: "Tariffs <b>lift</b> inflation; tariffs again.", textLang: "en", lang: "vi", seen: new Set<TermId>() }));
  assert.equal(html, '<a class="term" href="/learn/tariff?lang=vi">Tariffs</a> &lt;b&gt;lift&lt;/b&gt; <a class="term" href="/learn/inflation?lang=vi">inflation</a>; tariffs again.');
  console.log("LEARN PAGES OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
