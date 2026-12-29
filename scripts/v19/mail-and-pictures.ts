/** V_61: what an email and a share picture say to somebody who did not write them: names, not codes; the reader's clock; the reason and the way out; no empty boxes and nothing over the edge. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

for (const k of ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "APP_PASSWORD", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL", "SMTP_URL"]) delete process.env[k];
process.env.RESEND_API_KEY = "re_test";
process.env.APP_URL = "https://invest.example.app";
const sent: { subject: string; html: string; text: string; headers?: Record<string, string> }[] = [];
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  assert.ok(String(url).startsWith("https://api.resend.com"), `asked ${url}`);
  sent.push(JSON.parse(String(init!.body)));
  return new Response(JSON.stringify({ id: "x" }), { status: 200 });
}) as typeof fetch;

(async () => {
  const A = await import("../../src/lib/alerts");
  const { makeT } = await import("../../src/lib/i18n");
  const { LANGUAGES } = await import("../../src/lib/languages");
  const { getJSON, setJSON } = await import("../../src/lib/store");
  const { inARow } = await import("../../src/lib/one-stop");
  const P = await import("../../src/lib/picture-text");
  const en = makeT("en");
  const OFF = `https://invest.example.app${A.MAIL_OFF_PATH}`;

  /* ---------------- alerts: names, sizes, all decimals of a currency */
  const Q = (symbol: string, price: number, changePct: number) => ({ symbol, price, changePct, prevClose: price, basis: "level" });
  const rule = (symbol: string, op: string, value: number) => ({ id: symbol + op, symbol, op, value, repeat: false, active: true, createdAt: "" });
  const rules = { ...A.DEFAULT_ALERTS, priceAlerts: [rule("EURUSD=X", "above", 1.065), rule("JPY=X", "below", 163.5), rule("^VNINDEX.VN", "above", 1500), rule("NVDA", "pct_down", 2), rule("AMD", "pct_up", 2), rule("CL=F", "above", 70)] };
  const quotes = [Q("EURUSD=X", 1.0679, 0.04), Q("JPY=X", 162.67, -0.2), Q("^VNINDEX.VN", 1571.66, 0.95), Q("NVDA", 140.98, -3.21), Q("AMD", 200, 3.5), Q("CL=F", 71.5, 1)];
  const titles = (lang: string) => A.evaluatePriceRules(rules as never, quotes as never, ["FPT.VN"], "2026-12-29", makeT(lang as never)).events;
  assert.deepEqual(titles("en").map((e) => `${e.title} | ${e.detail}`), [
    "EUR/USD rose above 1.0650 | 1.0679 (+0.04%)",
    "USD/JPY fell below 163.50 | 162.67 (-0.20%)",
    "VN-Index rose above 1,500 | 1,572 (+0.95%)",
    "NVDA is down 3.21% today | 140.98 (-3.21%)",
    "AMD is up 3.50% today | 200.00 (+3.50%)",
    "Oil rose above 70.00 | 71.50 (+1.00%)",
  ]);
  for (const { code } of LANGUAGES) for (const e of titles(code)) assert.doesNotMatch(e.title, /=X|=F|\^|\.VN|-3\.21/, `${code}: a code or a double minus: ${e.title}`);

  /* ---------------- an event ahead: its name in the reader's language, and its date ("tomorrow" was Monday on a Friday) */
  const fed = [{ date: "2026-12-28", time: "14:00 ET", title: "FOMC rate decision", kind: "macro", importance: 3 }, { date: "2026-12-28", time: "before open", title: "NVDA earnings", ticker: "NVDA", kind: "earnings", importance: 2 }];
  const ahead = (lang: string) => A.evaluateBriefingRules(A.DEFAULT_ALERTS, [], undefined, fed as never, ["NVDA"], "2026-12-25", "2026-12-28", makeT(lang as never), lang as never);
  assert.deepEqual(ahead("en").map((e) => `${e.title} | ${e.detail}`), [`Mon, Dec 28: ${en("cal.fomc")} | 14:00 ET`, `Mon, Dec 28: ${en("cal.earningsOf", { sym: "NVDA" })} | ${en("cal.beforeOpen")}`]);
  for (const { code } of LANGUAGES) {
    assert.equal(ahead(code).length, 2);
    assert.ok(ahead(code)[0].title.includes(makeT(code)("cal.fomc")), `${code}: ${ahead(code)[0].title}`);
    assert.equal(ahead(code)[1].detail, makeT(code)("cal.beforeOpen"));
  }

  /* ---------------- the hours of an alert email are the reader's */
  const now = new Date("2026-12-29T14:10:00Z");
  const one = [{ key: "k", kind: "price", title: "x", tone: "up" }] as never;
  await setJSON("alerts:settings", { ...A.DEFAULT_ALERTS, enabled: true, email: "me@example.com" });
  for (const [settings, hour, city] of [
    [{ briefingLanguage: "en", timeZone: "auto", deviceZone: "Asia/Ho_Chi_Minh" }, "9:10 PM", "Hanoi"],
    [{ briefingLanguage: "en", timeZone: "Europe/Berlin", deviceZone: "Asia/Ho_Chi_Minh" }, "3:10 PM", "Frankfurt"],
    [{ briefingLanguage: "vi", timeZone: "auto" }, "21:10", "Hà Nội"],
    [{ briefingLanguage: "en" }, "9:10 AM", "New York"],
  ] as const) {
    await setJSON("settings", settings);
    await setJSON("alerts:pending", [{ key: "price:a", kind: "price", title: "X rose", tone: "up", at: now.toISOString() }]);
    sent.length = 0;
    assert.equal((await A.sendAlertDigest(now)).sent, 1);
    assert.ok(sent[0].text.replace(/[\u202f\u00a0]/g, " ").includes(`• ${hour} X rose`) && sent[0].text.includes(city) && sent[0].html.includes(city), `${JSON.stringify(settings)}: ${sent[0].text}`);
    assert.equal(sent[0].headers?.["List-Unsubscribe"], `<${OFF}>`, "a mail app can offer the way out");
  }
  assert.ok(A.renderAlerts(one, en, "en", now, "Asia/Tokyo").html.includes("Tokyo"), "alerts sent at once too");
  // Sent at once, through the whole path.
  await setJSON("settings", { briefingLanguage: "en", timeZone: "auto", deviceZone: "Asia/Tokyo" });
  await setJSON("alerts:settings", { ...A.DEFAULT_ALERTS, enabled: true, digest: false, email: "me@example.com", highConfidence: { enabled: true, min: 50 } });
  sent.length = 0;
  await A.predictionAlerts([{ interest: "SPY", ticker: "SPY", direction: "up", confidence: 80, horizon: "today", action: "BUY", actionTrigger: "t", rationale: "", risks: "" } as never], [], [{ id: "i", name: "SPY", query: "", tickers: ["SPY"] }], now);
  assert.ok(sent.length === 1 && sent[0].text.includes("11:10 PM Tokyo"), sent[0]?.text);

  /* ---------------- why it came, and the way out, in every email but a test */
  const digest = { section: "us", language: "en", generatedAt: now.toISOString(), provider: "x", news: [], analysis: { headline: "Head", summary: ["One."], mood: "mixed", movers: [], events: [] }, stories: [] };
  const call = (horizon: string) => ({ interest: "US stocks", ticker: "^GSPC", direction: "up", confidence: 62, horizon, action: "BUY", actionTrigger: "If it holds.", rationale: "", risks: "" });
  for (const { code } of LANGUAGES) {
    const t = makeT(code);
    const name = t("sec.us");
    for (const calm of [false, true]) {
      const m = A.renderSectionMail("us", digest as never, [call("today"), call("this week")] as never, t, code, now, "UTC", null, calm);
      const why = t("mail.sectionWhy", { section: name });
      assert.ok(m.text.endsWith(`${why}\n${OFF}`), `${code}: ${m.text.slice(-200)}`);
      assert.ok(m.html.includes(`href="${OFF}"`) && !m.text.includes(t("mail.footer")) && !m.html.includes(t("mail.footer").split(t("set.alerts"))[0]), `${code}: a subscriber without alerts was told that alerts are on`);
      if (!calm) assert.ok(m.text.includes(t("calls.today")) && m.text.includes(t("calls.thisWeek")) && m.html.includes(t("calls.thisWeek")), `${code}: two calls on one market say for how long each is`);
    }
    for (const key of ["mail.footer", "mail.sectionWhy"] as const) assert.ok(t(key).includes(t("set.alerts")), `${code}: ${key} names the page in Settings by its own name, which is the link`);
    const mine = A.renderMorning({ interests: [], digests: { interests: { ...digest, section: "interests" } as never }, calendar: fed as never }, t, code, now, "UTC");
    assert.ok(mine.text.endsWith(`${t("mail.footer")}\n${OFF}`) && mine.html.includes(`href="${OFF}"`), code);
    assert.ok(mine.text.includes(t("cal.fomc")) && mine.html.includes(t("cal.beforeOpen")) && !mine.html.includes("before open".toUpperCase()), `${code}: the calendar in the reader's language`);
  }
  await setJSON("settings", { briefingLanguage: "de" });
  sent.length = 0;
  await A.sendTestEmail("me@example.com");
  assert.ok(sent.length === 1 && !sent[0].headers && !sent[0].text.includes(makeT("de")("mail.footer")), "a test was asked for: no reason, nothing to turn off");
  // The app knows the address.
  const hooks = readFileSync(path.join(__dirname, "../../src/components/shell/hooks.ts"), "utf8");
  assert.ok(hooks.includes(`location.hash !== "${A.MAIL_OFF_PATH.slice(1)}"`), "useMailLink listens to the address in the emails");
  assert.ok((await getJSON("alerts:settings")) !== null);

  /* ---------------- sentences behind each other */
  assert.equal(inARow(["一。", "二。", "", "Three.", "Four."]), "一。二。Three. Four.");
  assert.equal(inARow(["上がりました。", "いちばん"]), "上がりました。いちばん");

  /* ---------------- pictures: only signs that are drawn. The list was seen on Dec 29 2026, each sign alone. */
  const BOXES = /[✕✓✗≈～⌘≥＝₹＋＜＞｜￥＄￠￡≠≤▲▼△▽●○◆■□★☆₩₫₽₿№℃①②③Ⅱ㈱]|\p{Extended_Pictographic}/u;
  const all = "a✕✓✗≈～⌘≥＝₹＋＜＞｜￥＄￠￡≠≤▲▼△▽●○◆■□★☆₩₫₽₿№℃①②③Ⅱ㈱🇻🇳👍🏽❤️😀b";
  assert.doesNotMatch(P.drawn(all), BOXES, P.drawn(all));
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? files(path.join(dir, f)) : /\.tsx?$/.test(f) ? [path.join(dir, f)] : []));
  const signs = new Set(files(path.join(__dirname, "../../src")).flatMap((f) => readFileSync(f, "utf8").match(/\p{S}/gu) ?? []));
  assert.ok(signs.size > 20, `${signs.size} signs in our own words`);
  for (const s of signs) assert.doesNotMatch(P.drawn(`x ${s} y`), BOXES, `our own words have "${s}"`);
  for (const [from, to, lang] of [
    ["1ユーロ＝1.07ドル", "1ユーロ=1.07ドル", "ja"],
    ["日経▲3.2%", "日経−3.2%", "ja"],
    ["VN-Index ▲3.2%", "VN-Index ↑3.2%", "vi"],
    ["Vàng ▼ 2%", "Vàng ↓2%", "vi"],
    ["Giá ≥ 100 ₫", "Giá >= 100 đ", "vi"],
    ["12월 21일～27일", "12월 21일–27일", "ko"],
    ["Apple® 🍎 rises", "Apple rises", "en"],
    ["No signs, +1.5% & $3 → 4€", "No signs, +1.5% & $3 → 4€", "en"],
  ]) assert.equal(P.drawn(from, lang), to);

  /* ---------------- every text of a picture goes through it, however deep, and the note never lies on the source */
  const React = await import("react");
  Object.assign(globalThis, { React });
  const h = React.createElement;
  const { ShareFrame, WIDE_ROOM, WIDE_WIDTH } = await import("../../src/components/share-frame");
  const shown = JSON.stringify(ShareFrame({ lang: "ja", right: "A＝", foot: ["B≥", "C≤"], children: h("div", null, h("div", null, "D＝", 5, [h("span", { key: 1 }, "E▲3")]), false, null) }));
  assert.ok(!BOXES.test(shown) && ["A=", "B>=", "C<=", "D=", "E−3"].every((x) => shown.includes(`"${x}"`)), shown);
  const styleOf = (text: string) => JSON.parse(`{${new RegExp(`"style":\\{[^{}]*\\}(?=,"children":"${text}")`).exec(shown)![0]}}`).style;
  assert.deepEqual([styleOf("B>=").flex, styleOf("C<=").flexShrink], [1, 0], "a long note wraps beside its source (seen: with flexShrink alone it is printed over it)");

  /* ---------------- the longest text a route lets through has room, in wide letters too */
  const long: Record<string, string> = { zh: "市场今天因为石油价格上涨而大幅波动，".repeat(30), ja: "原油価格の上昇を受けて市場は大きく動き、".repeat(30), ko: "유가 상승으로 시장이 크게 움직였다 ".repeat(30), en: "Oil prices moved the markets a lot today ".repeat(30) };
  for (const [lang, text] of Object.entries(long)) {
    const cut = P.cutTo(text, 130);
    assert.ok(P.letters(cut) <= 130 && P.letters(cut) > 100 && cut.endsWith("…") && !/[,，、 ]…$/.test(cut), `${lang}: ${cut}`);
    const size = P.sizeFor(cut, [70, 60, 52], 1.22, WIDE_WIDTH, WIDE_ROOM * 0.7);
    assert.ok(P.heightOf(cut, size, 1.22, WIDE_WIDTH) <= WIDE_ROOM * 0.75, `${lang}: ${size} px`);
  }
  assert.equal(P.cutTo("Short  title", 130), "Short title");
  // By hand, not with `letters` itself: a wide letter is as wide as the text is high, so 1072 px hold 16 of them at 66 px, and 130 usual letters are 70 wide ones.
  assert.ok(P.cutTo("金".repeat(200), 130).length <= 71 && P.cutTo("a".repeat(200), 130).length === 130, "a wide letter counts as almost two");
  for (const c of ["金", "の", "값", "，"]) assert.ok(P.heightOf(c.repeat(34), 66, 1, 1072) >= 3 * 66, `${c}: 34 letters of 66 px need three lines`);
  assert.equal(P.heightOf("a".repeat(28), 66, 1, 1072), 66, "28 usual letters stay on one line");
  assert.equal(P.heightOf("a".repeat(40), 66, 1, 1072), 2 * 66, "40 need two");
  assert.equal(P.sizeFor("Short", [70, 60, 52], 1.22, WIDE_WIDTH, WIDE_ROOM), 70);
  // No route counts letters by itself.
  const routes = files(path.join(__dirname, "../../src/app")).filter((f) => /image[\\/]route\.tsx$/.test(f));
  assert.ok(routes.length >= 8, `${routes.length} picture routes`);
  for (const f of routes) assert.doesNotMatch(readFileSync(f, "utf8"), /\bclip\(|\.length > \d+ \?/, `${f}: letters are not equally wide (cutTo, sizeFor)`);
  console.log("MAIL AND PICTURES OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
