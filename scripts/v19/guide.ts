/** V_36: the pages for beginners: seven lessons (/start) and "Is this a scam?" (/safe), in 8 languages. */
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { TermId } from "../../src/lib/terms/ids";
import type { SignId } from "../../src/lib/guide/types";

(globalThis as { React?: unknown }).React = React;

const h = React.createElement;

(async () => {
  const { GUIDES } = await import("../../src/lib/guide/all");
  const { LESSONS, SIGNS, ANSWERS } = await import("../../src/lib/guide/types");
  const { LANGUAGES, langInfo } = await import("../../src/lib/languages");
  const { afterFees, feeExample, FEE_EXAMPLE } = await import("../../src/lib/guide/fees");
  const { LessonPicture, indexMove, INDEX_EXAMPLE } = await import("../../src/components/lesson-picture");
  const { Lessons, lessonToOpen } = await import("../../src/components/lessons");
  const { readNumber } = await import("../../src/components/fee-calc");
  const { verdict } = await import("../../src/components/scam-check");
  const { finderIn } = await import("../../src/lib/terms/all");
  const { markTerms } = await import("../../src/lib/terms/match");

  /* every text is there, in every language, with the same shape and the same {places} */
  const shape = (v: unknown, at = ""): string[] =>
    typeof v === "string" ? (assert.ok(v.trim(), `empty: ${at}`), [`${at}:${(v.match(/\{\w+\}/g) ?? []).sort().join()}`]) : Object.entries(v as object).flatMap(([k, x]) => shape(x, `${at}.${k}`));
  const paragraphs = (s: string[]) => s.filter((x) => !/\.lessons\.\w+\.text\./.test(x));
  for (const { code } of LANGUAGES) assert.deepEqual(paragraphs(shape(GUIDES[code])).sort(), paragraphs(shape(GUIDES.en)).sort(), code);

  /* each lesson: under 150 words, one picture, one question; the reader's glossary knows the words it uses */
  const TERMS: Record<(typeof LESSONS)[number], TermId[]> = { index: ["index", "stock", "fund"], share: ["stock", "fund"], prices: ["interest-rate"], risk: [], fees: [], page: [], who: [] };
  for (const { code } of LANGUAGES) {
    const words = new Intl.Segmenter(code, { granularity: "word" });
    for (const id of LESSONS) {
      const l = GUIDES[code].start.lessons[id];
      const text = l.text.join(" ");
      const n = [...words.segment(text)].filter((w) => w.isWordLike).length;
      assert.ok(n < 150, `${code} ${id}: ${n} words`);
      assert.equal(l.options.length, 3);
      assert.equal(new Set(l.options).size, 3);
      const found = new Set<TermId>();
      markTerms(text, finderIn(code, true), found, 99);
      for (const t of TERMS[id]) assert.ok(found.has(t), `${code} ${id}: the glossary does not find "${t}"`);
      const pic = renderToStaticMarkup(h(LessonPicture, { id, labels: l.labels, lang: code }));
      assert.match(pic, /aria-hidden="true"/);
      for (const label of l.labels) if (label) assert.ok(pic.includes(renderToStaticMarkup(h("i", null, label)).slice(3, -4)), `${code} ${id}: "${label}" is not in the picture`);
    }
  }

  /* no product, no broker, no advice: in any language. "Nobody can promise" is fine, a promise is not. */
  const FORBIDDEN: [RegExp, string][] = [
    [/\b(vanguard|blackrock|ishares|vinacapital|dragon capital|ssi\b|vndirect|techcom|fidelity|robinhood|etoro|binance|coinbase|trade republic|scalable|boursorama|interactive brokers|revolut|charles schwab|rakuten|楽天|sbi|toss|kiwoom|키움|비트코인|bitcoin|比特币|ビットコイン)\b/i, "names a product or firm"],
    [/\b(buy now|you should buy|you should invest|we recommend|best (?:fund|etf|broker)|good investment)\b/i, "en"],
    [/nên mua|hãy mua|nên đầu tư|khuyến nghị|chúng tôi gợi ý|quỹ tốt nhất/i, "vi"],
    [/建议(?:你)?(?:买|投资)|应该(?:买|投资)|推荐|最好的基金|赶快买/, "zh"],
    [/おすすめ|買うべき|買いましょう|投資しましょう|推奨/, "ja"],
    [/추천|사세요|투자하세요|사야 합니다/, "ko"],
    [/recomendamos|deber[ií]as (?:comprar|invertir)|compra ya|el mejor fondo/i, "es"],
    [/nous (?:vous )?(?:recommandons|conseillons)|vous devriez (?:acheter|investir)|achetez|le meilleur fonds/i, "fr"],
    [/wir empfehlen|du solltest (?:kaufen|investieren)|kauf jetzt|der beste fonds/i, "de"],
  ];
  /** Never "this is safe": the page can only name signs. */
  const SAFE: Record<string, RegExp> = { en: /\bsafe\b|\btrustworthy\b|\blegit/i, vi: /an toàn|đáng tin|uy tín/i, zh: /安全|放心/, ja: /安全|安心/, ko: /안전|안심/, es: /segur[oa]\b|fiable/i, fr: /\bsûre?s?\b|fiable|sans danger/i, de: /\bsicher|seriös|unbedenklich/i };
  for (const { code } of LANGUAGES) {
    const all = JSON.stringify(GUIDES[code]);
    for (const [re, what] of FORBIDDEN) assert.doesNotMatch(all, re, `${code}: ${what}`);
    const { none, find, title, stop, picTitle, picFoot } = GUIDES[code].safe;
    for (const s of [none, find, title, stop, picTitle, picFoot]) assert.doesNotMatch(s, SAFE[code], `${code}: "${s}"`);
    assert.doesNotMatch(all, /—/, `${code}: long dash`);
  }

  /* the numbers in the texts are the ones the code works out */
  assert.equal(INDEX_EXAMPLE.reduce((a, c) => a + c.share, 0), 100);
  assert.equal(indexMove().toFixed(1), "1.4");
  assert.equal(Math.round((100 / 70 - 1) * 100), 43, "after a fall of 30%, a rise of 43% gets back");
  assert.deepEqual(feeExample(), { low: 25_500, high: 19_600, gap: 5_900 });
  assert.equal(afterFees(100, 0, 0, 40), 100);
  assert.equal(Math.round(afterFees(10_000, 5, 0, 20)), 26_533);
  for (const { code } of LANGUAGES) {
    const { index, risk, fees } = GUIDES[code].start.lessons;
    const dec = (x: number) => new Intl.NumberFormat(langInfo(code).locale).format(x);
    assert.ok(index.pic.includes(dec(1.4)) && index.pic.includes("60"), code);
    for (const s of [risk.text.join(" "), risk.pic, risk.labels.join(" ")]) assert.ok(s.includes("30") && s.includes("43"), `${code}: ${s}`);
    for (const s of [fees.text.join(" "), fees.pic]) assert.ok(s.includes(dec(FEE_EXAMPLE.low)) && s.includes(dec(FEE_EXAMPLE.high)) && s.includes(dec(FEE_EXAMPLE.amount)), `${code}: ${s}`);
    assert.match(risk.options[ANSWERS.risk], /100/, code);
    assert.ok(risk.text.join(" ").includes("1989") && risk.text.join(" ").includes("2024"), code);
  }

  /* numbers as people type them */
  for (const [s, n] of [["1.5", 1.5], ["1,5", 1.5], ["10.000", 10_000], ["10,000", 10_000], ["10 000", 10_000], ["1.000.000", 1e6], ["1,000.50", 1000.5], ["1.000,50", 1000.5], ["0.250", 0.25], ["-3", -3]] as const) assert.equal(readNumber(s), n, s);
  assert.equal(readNumber("1.250", false), 1.25, "a percentage is never in the thousands");
  for (const s of ["", "abc", "1e5", "5%", "--1", "."]) assert.ok(Number.isNaN(readNumber(s)), s);

  /* the lesson that opens, and the page without scripts */
  assert.equal(lessonToOpen([]), "index");
  assert.equal(lessonToOpen(["index", "prices"]), "share");
  assert.equal(lessonToOpen([...LESSONS]), "index");
  assert.equal(lessonToOpen(["gone-in-a-later-version"]), "index");
  const g = GUIDES.fr.start;
  const html = renderToStaticMarkup(h(Lessons, { lang: "fr", words: g, lessons: LESSONS.map((id) => ({ id, body: h("p", null, g.lessons[id].text[0]), ...g.lessons[id] })) }));
  for (const id of LESSONS) assert.ok(html.includes(renderToStaticMarkup(h("p", null, g.lessons[id].text[0]))), `${id} is in the page the server sends`);
  assert.equal((html.match(/<noscript>/g) ?? []).length, 7);

  /* the eight questions */
  const say = (a: string) => verdict(Object.fromEntries(SIGNS.map((s, i) => [s, { y: "yes", n: "no", u: "unsure" }[a[i]]]).filter(([, x]) => x)) as Partial<Record<SignId, "yes" | "no" | "unsure">>);
  assert.equal(say("").kind, "open");
  assert.equal(say("nnnnnnn").kind, "open", "nothing is said until all are answered");
  assert.equal(say("nnnnnnnn").kind, "none");
  assert.equal(say("nnnnnnnu").kind, "find");
  assert.deepEqual([say("y").kind, say("y").signs], ["signs", ["promise"]], "one sign is enough, from the first answer");
  assert.deepEqual(say("nuynnnny").signs, ["stranger", "name"]);

  /* official lists: the authority's own domain, https, no link shorteners */
  const { OFFICES, WORLD, officesFor, shownAddress, LISTED_ON } = await import("../../src/lib/guide/official");
  const HOMES = /(^|\.)(ssc\.gov\.vn|tinnhiemmang\.vn|investor\.gov|sec\.gov|ic3\.gov|fca\.org\.uk|fsa\.go\.jp|fss\.or\.kr|csrc\.gov\.cn|sfb\.gov\.tw|sfc\.hk|mas\.gov\.sg|bafin\.de|regafi\.fr|amf-france\.org|cnmv\.es|condusef\.gob\.mx|iosco\.org)$/;
  for (const l of [...OFFICES.flatMap((o) => o.links), WORLD]) {
    const u = new URL(l.url);
    assert.equal(u.protocol, "https:");
    assert.match(u.hostname, HOMES, l.url);
    assert.ok(l.url.startsWith(`https://${shownAddress(l.url)}`)); // the address shown is the one opened
  }
  assert.ok(!Number.isNaN(Date.parse(LISTED_ON)));
  for (const { code } of LANGUAGES) {
    const { first, rest } = officesFor(code);
    assert.ok(first.length && first.every(Boolean), code);
    assert.equal(first.length + rest.length, OFFICES.length);
    for (const o of [...first, ...rest]) assert.ok(o.links.some((l) => l.kind === "check" || l.kind === "warn"), o.region);
  }

  /* the front page's line: a first visit only, three days, gone once used */
  const { newHere, NEW_HERE_MS } = await import("../../src/lib/guide/new-here");
  const now = Date.parse("2026-12-22T13:00:00Z");
  assert.deepEqual(newHere(null, false, now), { show: true, keep: "2026-12-22T13:00:00.000Z" });
  assert.deepEqual(newHere(null, true, now), { show: false, keep: "done" }, "someone who read here before never sees it");
  assert.equal(newHere("2026-12-22T13:00:00.000Z", true, now + NEW_HERE_MS - 1).show, true);
  assert.equal(newHere("2026-12-22T13:00:00.000Z", true, now + NEW_HERE_MS).show, false);
  for (const odd of ["done", "", "x", "2030-01-01T00:00:00Z"]) assert.equal(newHere(odd, false, now).show, false, odd);

  /* stories about scams link to the questions; other kinds of fraud and look-alikes don't */
  const { isFraud } = await import("../../src/lib/guide/fraud");
  for (const s of ["FBI warns of crypto scams using AI voices", "Investment fraud cost Americans $6bn", "Lừa đảo đầu tư chứng khoán qua Zalo", "Bắt nhóm giả danh công ty chứng khoán", "警方破获投资诈骗案", "SNS型投資詐欺の被害が増加", "투자 사기 피해 급증", "La policía alerta de una estafa con criptomonedas", "Arnaques aux faux placements", "BaFin warnt vor Anlagebetrug", "Betrüger geben sich als Bank aus"]) assert.ok(isFraud(s), s);
  for (const s of ["Election fraud claims rejected by court", "Company settles accounting fraud case", "Scampi prices rise", "투자심리 사기 진작", "주식 사기 전에 볼 것", "Timo Werner wechselt", "Betrugsvorwurf gegen Minister", "Giá vàng tăng", "Fraude fiscale : une banque condamnée", ""]) assert.ok(!isFraud(s), s);

  /* reading aloud: short parts, nothing lost, in every language */
  const { speechParts } = await import("../../src/lib/speak");
  for (const { code } of LANGUAGES) {
    const all = LESSONS.flatMap((l) => GUIDES[code].start.lessons[l].text).join("\n");
    const parts = speechParts(all);
    assert.ok(parts.length > 3, code);
    assert.equal(parts.join("").replace(/\s/g, ""), all.replace(/\s/g, ""), code);
    for (const x of parts) assert.ok(x.length <= 260, `${code}: ${x.length} letters in one part`);
  }
  assert.deepEqual(speechParts("• 25.5 billion.\n\nNext"), ["25.5 billion.", "Next"], "a decimal point ends nothing");
  assert.deepEqual(speechParts(" \n"), []);

  /* a shared link always has a picture: a page's own openGraph replaces the site's, picture included */
  const { readdirSync, readFileSync } = await import("node:fs");
  for (const f of readdirSync("src/app", { recursive: true }) as string[]) {
    if (!/\.tsx$/.test(f) || f === "layout.tsx") continue;
    const src = readFileSync(`src/app/${f}`, "utf8");
    if (/openGraph:/.test(src)) assert.match(src, /openGraph:[^\n]*(\n[^\n]*){0,10}images/, `${f}: name a picture, or use pageMeta`);
  }
  const { pageMeta } = await import("../../src/lib/page-meta");
  const meta = pageMeta({ lang: "vi", at: (l) => `/start?lang=${l}`, title: "T", description: "D" });
  assert.deepEqual((meta.openGraph as { images: { url: string }[] }).images.map((i) => i.url), ["/opengraph-image"]);

  console.log("guide OK");
})();
