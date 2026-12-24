/**
 * V_47: stories over days. The matcher against pairs of real headlines (recorded Nov 20 to Dec 24 2026, each pair read by a person), what
 * the run keeps, what the story's page reads and costs, and the words in 8 languages.
 */
import assert from "node:assert/strict";
import { LANGUAGES } from "../../src/lib/languages";
import { sameEvent, signOf, threadFor, type Sign } from "../../src/lib/stories/thread";
import type { StoryCard } from "../../src/lib/stories/types";
import { storyDots } from "../../src/lib/story-dots";
import { fakeFetch, FAKE_URL, installClock, simEnv, since, snap } from "../redis-sim";

installClock("2026-12-24T12:00:00Z");
simEnv();
let refusing = false;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (refusing && url.startsWith(FAKE_URL)) return new Response(JSON.stringify({ error: "ERR max requests limit exceeded." }), { status: 400 });
  return fakeFetch(input, init);
}) as typeof fetch;

/* ---- the same event, days apart */
const SAME: [string, string][] = [
  ["Cohere and Aleph Alpha complete merger, target transatlantic sovereignty gains", "Cohere completes merger with Germany's Aleph Alpha to grow sovereign AI capacity"],
  ["Saudi-led coalition says Iran-backed Houthis strike Jeddah gas company", "Jeddah Gas Facility: Saudi Coalition Claims Houthi Drone Strike"],
  ["Kaiser nurses strike today across California over union’s AI concerns", "Thousands of Kaiser nurses across California begin 48-hour strike over AI concerns"],
  ["Taiwan’s Foxconn helping with a probe into theft of computer chips sold in China", "Foxconn helps Taiwan probe into theft of computer chips"],
  ["Serapha Bio Completes Boundless Bio Merger and $230 Million in Private Financings", "Boundless Bio (BOLD), Serapha Bio Complete Merger; Expects SERP-01 Data In 2027"],
  ["Grammarly and Authors Settle Lawsuit Over A.I. Tool", "Grammarly Agrees To Pay Up To $3.5 Million To Settle Lawsuit Over 'Expert Review' AI Tool"],
  ["Chứng khoán Stanley Brothers (VUA) lấy ý kiến cổ đông về việc đổi tên thành Chứng khoán MRISE", "Chứng khoán Stanley Brothers muốn đổi tên thành Chứng khoán MRISE"],
  ["Khởi công Dự án Nhà máy Điện gió SCI Hướng Việt với tổng vốn đầu tư hơn 1.300 tỷ đồng", "Khởi công dự án Nhà máy Điện gió SCI Hướng Việt (Quảng Trị)"],
  ["Ông Petri Deryng kể chuyện vay tiền ngân hàng đầu tư chứng khoán Việt Nam", "Ông Petri Deryng vay tiền ngân hàng để đầu tư chứng khoán Việt, thừa nhận đang lỗ 16%"],
];
/* ---- close in words, another event: each of these was linked by an earlier form of the rule */
const OTHER: [string, string][] = [
  ["Missouri attorney general sues TikTok over alleged harm to children", "Michigan sues TikTok over alleged deception and exploitation of children"],
  ["NC Supreme Court allows state’s lawsuit against TikTok to move forward", "Indiana Supreme Court rules mall shooting lawsuit can proceed against security company"],
  ["AG Coleman: Kentucky joins lawsuit against Dollar General", "Kentucky Attorney General Joins Federal Lawsuit Against Major AI Companies Seeking Stronger Safety Safeguards"],
  ["Mike Tyson defeats $2 million casino lawsuit", "Mike Tyson Beats Promoter’s Lawsuit Over U.S. Promotion For Pigeon Livestream"],
  ["Lawsuit says predator used Snapchat to rape Clovis teen. Tips on how to keep kids safe", "Man Killed Himself After Losing 401(k) Using Grok Betting Tips—Lawsuit"],
  ["Levi & Korsinsky Reminds Shareholders of a Lead Plaintiff Deadline of January 19, 2027 in FERVO ENERGY COMPANY Lawsuit - FRVO", "SMR Deadline: SMR Investors Have Opportunity to Lead NuScale Power Corporation Securities Fraud Lawsuit"],
  ["Central Bank of Armenia: exchange rates and prices of precious metals - 21-12-26", "Central Bank of Armenia: exchange rates and prices of precious metals - 22-12-26"],
  ["Gold and silver price today, December 14: Check rates of 24K, 22K gold in Delhi, Mumbai, Kolkata", "Gold and silver price today, December 21: Check rates of 24K, 22K gold in Delhi, Mumbai, Kolkata"],
  ["Stock market triggers next week: CPI inflation data, crude oil prices, FII flows among key factors to watch", "Stock market outlook for upcoming week Dec 21-25: US inflation data to FII flows - 5 factors to dictate Sensex, Nifty"],
  ["Stock market today: Dow, S&P 500, Nasdaq slip as Oracle drags tech", "Stock market today: Dow, S&P 500, Nasdaq rise as Oracle rebounds"],
  ["Thanh Hóa khởi tố 24 vụ án tham nhũng, chức vụ với 90 bị can trong năm 2026", "Sơn La khởi tố 9 bị can trong hai vụ án"],
  ["VKSND tỉnh Sơn La phê chuẩn khởi tố 03 bị can trong vụ buôn lậu gần 2 kg vàng từ Lào về Việt Nam", "VKSND tỉnh Sơn La phê chuẩn khởi tố 06 bị can sử dụng kết quả thí nghiệm giả trong khảo sát"],
  ["Một cá nhân vừa mua thêm 9 triệu cổ phiếu BMS, trở thành cổ đông lớn tại Chứng khoán Bảo Minh", "Một cá nhân mua 9.7 triệu cp, trở thành cổ đông lớn tại SAM Holdings"],
  ["Lễ khởi công Dự án Nhà máy điện rác Ninh Bình", "Khởi công Dự án Nhà máy Điện gió SCI Hướng Việt với tổng vốn đầu tư hơn 1.300 tỷ đồng"],
  ["Ban Quản lý dự án khu vực Vĩnh Phúc phấn đấu giải ngân 100% vốn đầu tư công năm 2027", "Một ban quản lý dự án ở Phú Thọ đặt mục tiêu giải ngân gần 5.000 tỉ đồng"],
  ["Masan 30 năm: Từ sức mạnh doanh nghiệp đến sự phát triển của chuỗi giá trị Việt", "Masan: Gắn kết phát triển doanh nghiệp với sự phát triển của cộng đồng"],
  ["Đẩy mạnh triển khai Nghị quyết 57-NQ/TW và các dự án camera thông minh", "Thực hiện Nghị quyết 57-NQ/TW: EVNSPC hướng tới doanh nghiệp số thông minh"],
  ["Tỷ giá hôm nay 14/12: Đồng USD đi ngang, tỷ giá trung tâm tăng 5 đồng", "Tỷ giá hôm nay 15/12: Đồng USD đi ngang, tỷ giá trung tâm giảm 3 đồng"],
  ["Thêm một dự án nhà ở xã hội cho gia đình lực lượng vũ trang trong Quân đội tại Khánh Hòa", "Khởi công dự án nhà ở xã hội dành cho lực lượng vũ trang Công an nhân dân tại phường Vĩnh Phúc"],
  ["PETROVIETNAM tăng tốc triển khai các dự án năng lượng trọng điểm", "PETROVIETNAM trước yêu cầu nâng tầm quản trị các dự án năng lượng trọng điểm"],
  // Found in a week the rule had not seen (Dec 1 to 8).
  ["Rocket Lab (NASDAQ: RKLB) Stock Could Reach $80 By 2030 As Iridium Deal Reshapes Its Earnings Picture", "Why Is Rocket Lab Corporation (RKLB) Down 8.9% Since Last Earnings Report?"],
  ["Tesla-SpaceX merger: What happens to shareholders' stock and voting power when Musk's companies unite", "New York Times sues Musk's SpaceXSI for copyright infringement over AI training"],
  ["Chấp thuận chủ trương đầu tư dự án điện gió hơn 2.000 tỷ đồng", "Phê duyệt chủ trương đầu tư hai dự án điện gió, điện mặt trời gần 4.000 tỉ đồng"],
  ["Đắk Lắk chấp thuận chủ trương đầu tư thêm một dự án điện mặt trời", "Chấp thuận chủ trương đầu tư dự án điện gió hơn 2.000 tỷ đồng"],
  ["TP.HCM sẽ hỗ trợ tối đa 8 tỉ đồng cho doanh nghiệp thiết kế chip bán dẫn", "Đề xuất hỗ trợ tối đa 32 tỷ đồng mỗi dự án thiết kế chip bán dẫn"],
  ["10 dự án, ý tưởng đạt giải cuộc thi Khởi nghiệp đổi mới sáng tạo Bắc Ninh 2026", "112 ý tưởng, dự án vào vòng bán kết Cuộc thi Khởi nghiệp đổi mới sáng tạo"],
  // And in five more (Nov 20 to 24).
  ["Investors Can Find Comfort In Mos Food Services' (TSE:8153) Earnings Quality", "Investors Can Find Comfort In Forval's (TSE:8275) Earnings Quality"],
  ["Taiwan tracks 2 Chinese military aircraft, 7 ships and 4 balloons", "Taiwan tracks 24 Chinese military aircraft, 12 ships and 2 balloons"],
  ["DPP authorities criticized for blocking cross-Straits cultural exchange - Global Times", "China’s cross-strait integration strategy: Taiwanese youth, economic opportunities, and a greater mix of cultural groups"],
];
const linked = (a: string, b: string) => {
  const x = signOf([a]), y = signOf([b]);
  return !!x && !!y && sameEvent(x, y);
};
for (const [a, b] of SAME) assert.ok(linked(a, b) && linked(b, a), `one event: ${a} | ${b}`);
for (const [a, b] of OTHER) assert.ok(!linked(a, b) && !linked(b, a), `two events: ${a} | ${b}`);
assert.ok(!linked(SAME[2][0], "Kaiser nurses in Oregon and Washington ratify contract after strike"), "another state, another strike");
assert.equal(signOf(["Chứng khoán hôm nay: VN-Index tăng 12 điểm"]), null, "a price report starts nothing");
assert.ok(!sameEvent(signOf([SAME[0][0]])!, { ...signOf([SAME[0][1]])!, lang: "vi" }), "never across two languages");

/* ---- which thread */
const sg = (t: string): Sign => signOf([t])!;
const t1 = [sg(SAME[0][0])], t2 = [sg(SAME[1][0])];
assert.equal(threadFor(sg(SAME[0][1]), [t2, t1]), 1);
assert.equal(threadFor(sg(SAME[0][1]), [t1, [...t1]]), -1, "two equally good threads are a doubt, and a doubt is no link");
assert.equal(threadFor(sg(SAME[0][1]), [[sg("Quantum lab in Zurich opens beamline for helium magnets"), sg(SAME[0][0])]]), -1, "a thread may not wander away from its first step");

const card = (id: string, at: string, title: string, o: Partial<StoryCard> = {}): StoryCard => ({
  id, scope: "world", kind: "important", lang: "en", explainedAt: at, outletsAtExplain: 2, title, outlets: ["Reuters", "AP"], what: `${title} was the news of the day, with details. A second sentence.`, why: "Why.", markets: [{ symbol: "BYND", direction: "down", text: "Fewer sales." }], world: "", past: null, watch: `Watch after ${id}.`, concepts: [], memberIds: [], ...o,
});

{
  const two = signOf(["Khởi công Dự án Khu đô thị mới Tiền Châu", "Khởi công Dự án Khu đô thị số 1 – Măng Đen"])!;
  const before = signOf(["Phó Thủ tướng Nguyễn Văn Thắng dự Lễ khởi công dự án Khu đô thị số 1 Măng Đen"])!;
  assert.ok(!two.n.includes("măng đen") && !sameEvent(two, before), "a story is recognized by the headline it shows, not by a second event grouped with it");
}
assert.deepEqual(storyDots(["2026-12-11", "2026-12-19", "2026-12-20", "2026-12-24", "2026-12-25"], ["2026-12-15", "2026-12-18", "2026-12-21", "2026-12-24"]), ["2026-12-21", "2026-12-24"], "a weekend's news stands on Monday, older and later days nowhere");

(async () => {
  const T = await import("../../src/lib/stories/threads");
  const P = await import("../../src/lib/stories/page");
  const store = await import("../../src/lib/store");
  const { saidKey } = await import("../../src/lib/said");
  const { PAGE_WORDS } = await import("../../src/lib/stories/page-words");

  assert.equal(T.firstSentence("The U.S. Senate passed the 3.5 trillion budget late on Friday. Markets rose."), "The U.S. Senate passed the 3.5 trillion budget late on Friday.");
  assert.equal(T.firstSentence("Short. But this one has enough words to stand on its own."), "Short. But this one has enough words to stand on its own.");

  /* ---- a week of runs */
  const run = (f: Parameters<typeof T.addToThreads>[0], cards: StoryCard[], now: string) => T.addToThreads(f, cards, new Map(cards.map((c) => [c.id, signOf([c.title])])), new Date(now));
  const a = card("a", "2026-12-18T09:00:00.000Z", SAME[0][0]), x = card("x", "2026-12-18T09:00:00.000Z", SAME[1][0]);
  let r = run(null, [a, x], "2026-12-18T09:01:00Z");
  assert.equal(r.file.threads.length, 2);
  assert.equal(r.marks.size, 0, "a first step has no past");
  r = run(r.file, [card("a", "2026-12-18T15:00:00.000Z", SAME[0][0])], "2026-12-18T15:01:00Z");
  assert.equal(r.file.threads[0].steps.length, 1, "the same words again are no step");
  r = run(r.file, [card("b", "2026-12-22T09:00:00.000Z", SAME[0][1])], "2026-12-22T09:01:00Z");
  assert.deepEqual(r.marks.get("b"), { id: "a", n: 1, since: a.explainedAt });
  assert.deepEqual(r.file.threads.map((t) => t.steps.map((s) => s.id)), [["a", "b"], ["x"]]);
  const before = JSON.stringify(r.file.threads);
  r = run(r.file, [card("p", "2026-12-22T10:00:00.000Z", "Stock market today: Dow slips as Cohere and Aleph Alpha complete merger")], "2026-12-22T10:01:00Z");
  assert.equal(JSON.stringify(r.file.threads), before, "a price report joins nothing");
  r = run(r.file, [], "2027-01-18T10:00:00Z");
  assert.deepEqual(r.file.threads.map((t) => t.steps.map((s) => s.id)), [["b"]], "30 days, then the oldest steps go");

  /* ---- one key stays small, and a story that goes on is kept before single ones */
  const nouns = (i: number) => `Zq${i.toString(36)}ra Vol${i.toString(36)}max Pel${i}dia`;
  let big = run(null, [card("a", "2026-12-01T09:00:00.000Z", SAME[0][0]), card("b", "2026-12-02T09:00:00.000Z", SAME[0][1])], "2026-12-02T10:00:00Z").file;
  for (let d = 0; d < 20; d++) {
    const at = new Date(Date.parse("2026-12-03T09:00:00Z") + d * 86400_000).toISOString();
    big = run(big, Array.from({ length: 30 }, (_, i) => card(`n${d}-${i}`, at, `Company ${nouns(d * 30 + i)} opens biorefinery plant near fjord`, { what: "w ".repeat(120) })), at).file;
  }
  assert.ok(JSON.stringify(big.threads).length <= T.MOST_CHARS + 1000, String(JSON.stringify(big.threads).length));
  assert.ok(big.threads.some((t) => t.id === "a" && t.steps.length === 2), "the story with steps stays");
  assert.ok(big.threads.some((t) => t.id === "n19-29"), "and the newest single ones");

  /* ---- what the story's page reads */
  const day = 86400_000, now = Date.now();
  const at = (d: number) => new Date(now - d * day).toISOString();
  const steps = [a, card("b", "", SAME[0][1])];
  let file = run(null, [{ ...steps[0], explainedAt: at(9) }], at(9)).file;
  file = run(file, [{ ...steps[1], explainedAt: at(5) }], at(5)).file;
  const three = run(file, [card("c", at(0.1), "Cohere picks new chief as Aleph Alpha merger completes")], at(0.1));
  file = three.file;
  const mark = three.marks.get("c")!;
  assert.equal(mark.n, 2);
  await store.setJSON(T.threadsKey("world"), file);
  const c = card("c", at(0.1), "Cohere picks new chief as Aleph Alpha merger completes", { thread: mark });
  await store.setJSON("digest:world:en", { section: "world", generatedAt: at(0.1), language: "en", provider: "gemini:x", news: [], quotes: [], analysis: { headline: "", summary: [], events: [], outlooks: [] }, stories: [c, card("lone", at(0.1), "Lone story")] });
  const used = async <V>(fn: () => Promise<V>) => {
    const s = snap();
    return { v: await fn(), n: since(s).total };
  };
  let p = await used(() => P.readStoryPage("world", "c", "en"));
  assert.ok(p.v.kind === "ok" && p.v.view.past?.before.map((s) => s.id).join() === "a,b" && !p.v.view.past.now);
  assert.equal(p.v.kind === "ok" && p.v.view.past!.before[1].watch, "Watch after b.", "what we said to watch, next to what happened");
  assert.ok(p.n <= 2, `the briefing and the threads: ${p.n}`);
  p = await used(() => P.readStoryPage("world", "lone", "en"));
  assert.ok(p.v.kind === "ok" && p.v.view.past === null && p.n === 0, "a story without a past costs nothing more");
  p = await used(() => P.readStoryPage("world", "a", "en"));
  assert.ok(p.v.kind === "short" && p.v.step.id === "a" && p.v.past.now?.id === "c" && p.v.past.now.alive, "a deleted story still tells its short version and where it went");
  p = await used(() => P.readStoryPage("world", "never", "en"));
  assert.equal(p.v.kind, "gone");
  /* in the reader's language where the day was translated, never by AI */
  await store.setJSON(saidKey("world", at(5).slice(0, 10), "vi"), { lang: "vi", at: at(5), stories: [{ id: "b", title: "Tiêu đề", what: "Một câu đủ dài để đứng riêng một mình ở đây.", watch: "Theo dõi.", outlets: [], symbols: [], at: at(5) }] });
  P.resetStoryPages();
  p = await used(() => P.readStoryPage("world", "c", "vi"));
  assert.ok(p.v.kind === "ok");
  assert.deepEqual(p.v.kind === "ok" && p.v.view.past!.before.map((s) => [s.lang, s.title, s.watch]), [["en", a.title, undefined], ["vi", "Tiêu đề", "Theo dõi."]]);

  /* ---- the store refusing: the page says so, a run goes on */
  refusing = true;
  P.resetStoryPages();
  const quiet = console.error;
  console.error = () => {};
  const kept = await T.keepThreads("world", null, [c], new Map([["c", signOf([c.title])]]), new Date());
  assert.equal(kept[0].id, "c");
  console.error = quiet;
  refusing = false;

  for (const { code } of LANGUAGES) {
    const w = PAGE_WORDS[code];
    for (const k of ["more", "expected", "asWritten", "wentOn", "short", "newest", "thatDay", "joined", "overDays", "dots", "noDays"] as const) assert.ok(w[k]?.trim(), `${code}.${k}`);
    assert.ok(w.more.includes("{n}"), code);
  }
  console.log("STORY THREADS OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
