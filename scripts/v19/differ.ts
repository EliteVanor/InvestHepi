/** V_48: "Reports give different numbers", on real headlines recorded from Nov 20 to Dec 24 2026 and on made-up ones for deaths and deals. */
import assert from "node:assert/strict";
import { clusterStories } from "../../src/lib/stories/cluster";
import { differOf, MOST_SAID, withDiffer } from "../../src/lib/stories/differ";
import { plainStories } from "../../src/lib/stories/plain";

const item = (title: string, i: number, source = `Outlet ${i}`) => ({ id: `d${i}-${title.length}`, title, source, link: `https://o${i}.test/a`, publishedAt: new Date(Date.UTC(2026, 11, 24, 12 - i)).toISOString() });
const said = (...titles: string[]) => differOf(titles.map((t, i) => item(t, i)))?.map((s) => s.words) ?? null;

// Real pairs: one story, two figures.
assert.deepEqual(said("Taiwan central bank raises rates to 2.125% for first time since 2024", "Taiwan hikes rates for the first time since 2023"), ["since 2024", "since 2023"]);
assert.deepEqual(said("Nasdaq tăng hơn 8%, chứng khoán Mỹ thăng hoa", "Chứng khoán Mỹ bứt phá, chỉ số Nasdaq tăng hơn 4%"), ["Nasdaq tăng hơn 8%", "Nasdaq tăng hơn 4%"]);
assert.deepEqual(said("VN-Index giảm 26 điểm, loạt giao dịch thỏa thuận lớn tại VJC, MSB, MCH...", "VN-Index giảm 13 điểm, loạt giao dịch thỏa thuận lớn tại VJC, MSB, MCH..."), ["VN-Index giảm 26 điểm", "VN-Index giảm 13 điểm"]);
assert.deepEqual(said("Tỷ giá USD hôm nay 8/12: Tỷ giá trung tâm giảm 5 đồng", "Sáng 8/12: Tỷ giá trung tâm giảm 6 đồng"), ["trung tâm giảm 5 đồng", "trung tâm giảm 6 đồng"]);

// Made up: deaths, a deal, a count, a price.
assert.deepEqual(said("At least 12 dead after bus crash in Peru", "Bus crash kills 15 in Peru"), ["At least 12 dead", "crash kills 15 in Peru"]);
assert.deepEqual(said("Three killed, 20 injured in blast in Lagos", "Lagos blast kills four, injures 20"), ["Three killed", "blast kills four"]);
assert.deepEqual(said("Lũ quét ở Lào Cai: 12 người thiệt mạng, 3 người mất tích", "Lũ quét Lào Cai làm 14 người chết"), ["12 người thiệt mạng", "Lào Cai làm 14 người chết"]);
assert.equal(said("Microsoft to buy Discord for $5.2 billion", "Microsoft agrees $6bn deal for Discord")?.length, 2);
assert.equal(said("US adds 142,000 jobs in November", "US adds 150,000 jobs in November")?.length, 2);
assert.equal(said("Oil jumps 4% after OPEC cut", "Oil climbs 3% on OPEC cut")?.length, 2, "jumps and climbs are one word for a rise");

// Real pairs that agree, or that speak of two things: nothing is said.
const QUIET: string[][] = [
  ["Ninh Bình khởi công siêu dự án 13.850 tỉ đồng nối Nam Định - Hoa Lư", "Ninh Bình khởi công dự án gần 14.000 tỷ đồng kết nối Hoa Lư - Nam Định"],
  ["Doanh nghiệp hơn 1 tháng tuổi trúng đấu giá 5 lô đất và 3,790 căn hộ Thủ Thiêm gần 18,314 tỷ", "Doanh nghiệp 1 tháng tuổi trúng đấu giá hơn 18.300 tỉ đồng tại Thủ Thiêm, đại gia nào đứng sau?"],
  ["Ninh Bình thông qua danh mục 157 dự án phải thu hồi đất", "Nghệ An thông qua danh mục 238 dự án phải thu hồi đất"],
  ["VN-Index có thể lên 1.940 điểm năm 2027", "Vietcap dự báo VN-Index đạt 1.915 điểm trong năm 2027, gọi tên 10 cổ phiếu tiềm năng"],
  ["Chứng khoán hôm nay 18/12/2026: VN-Index giảm 5,3 điểm, cổ phiếu dầu khí toả sáng", "Chứng khoán ngày 18/12: VN-Index giảm 5 điểm"],
  ["10-year Treasury yield rises to 5.024% after hotter-than-expected PCE inflation", "10-year Treasury yield rises to 5.02% as inflation remains elevated"],
  ["10-year Treasury yield drops to 4.809% as investors seek bond protection", "10-Year Treasury Yield Falls to 4.824% as Investors Buy Bonds"],
  ["Chứng khoán Maybank bị phạt 137 triệu đồng do vi phạm quy định", "Chứng khoán Maybank bị phạt 137,5 triệu đồng do vi phạm quy định về nhận biết khách hàng"],
  ["Khởi tố 11 bị can liên quan vụ án mua bán dâm gây xôn xao dư luận tại Huế", "Huế khởi tố 4 bị can vụ hối lộ, 11 bị can vụ mua dâm, môi giới mại dâm"],
  ["Vedan Việt Nam nhận Giải thưởng Top 30 doanh nghiệp Công nghiệp, Thương mại, Dịch vụ", "Vinh danh 126 doanh nghiệp công nghiệp, thương mại, dịch vụ tiêu biểu năm 2026"],
  ["Tỷ giá USD hôm nay 21/12: Tỷ giá trung tâm giảm 5 đồng", "Tỷ giá USD hôm nay 21/12: Tỷ giá trung tâm giảm còn 25.720 đồng/USD"],
  ["Why Is Redwire Corporation (RDW) Up 18.6% Since Last Earnings Report?", "Why Is New York Times (NYT) Up 9.6% Since Last Earnings Report?"],
  ["Mortgage Rate History: 1970s To 2026", "Mortgage rate history: 1972 to 2026"],
  ["Trade deals open doors to 45% of global economy for India, says PM Modi", "‘Nearly 50% of global economy now open to India’: PM Modi hails US, EU, Canada trade deals"],
  ["U.S. inflation slows to 3.8% in November as core PCE hits 3.4%", "Core PCE Inflation Hits Three-Year High of 3.4% in November"],
  ["Israeli strikes kill 23 people in Gaza", "Israeli strikes kill at least 23 in Gaza"],
  ["Fire kills 5 in Texas", "Fire kills 3 in Ohio"],
  ["Inflation falls to 3.1%", "Inflation falls 0.2%"],
  ["Olin and Huntsman set January 4 deadline", "Olin and Huntsman set January 12 deadline"],
];
for (const q of QUIET) assert.equal(said(...q), null, q.join(" / "));

// One outlet that wrote twice does not disagree with itself, and nobody is named twice.
assert.equal(differOf([item("Bus crash kills 15 in Peru", 0, "AP"), item("Bus crash kills 12 in Peru", 1, "AP")]), null);
const many = differOf([15, 14, 13, 12, 11].map((n, i) => item(`Bus crash kills ${n} in Peru`, i)))!;
assert.equal(many.length, MOST_SAID);
assert.equal(new Set(many.map((s) => s.source)).size, MOST_SAID);
assert.ok(many[0].at > many[1].at, "the newest first");
for (const s of many) assert.ok(s.link.startsWith("https://") && s.lang === "en");

// Every piece is the outlet's own words, so a translated headline is not quoted.
const vi = { ...item("Xe buýt gặp nạn ở Peru", 1), titleOrig: "Bus crash kills 12 in Peru" };
assert.deepEqual(differOf([item("Bus crash kills 15 in Peru", 0), vi])?.map((s) => s.words), ["crash kills 15 in Peru", "crash kills 12 in Peru"]);

// The plain cards carry it (no AI), a card without its reports keeps what it had, and one whose reports agree now loses it.
const stories = clusterStories(["Bus crash kills 15 in southern Peru", "Bus crash kills 12 in southern Peru"].map((t, i) => item(t, i)), null, new Date("2026-12-24T13:00:00Z"));
assert.equal(plainStories(stories, [])[0].differ?.length, 2);
const card = { id: "x", differ: many };
assert.equal(withDiffer(card, undefined), card);
assert.equal("differ" in withDiffer(card, [item("Bus crash kills 15 in Peru", 0), item("Peru bus crash: 15 killed", 1)]), false);
console.log("v48 differ OK");
