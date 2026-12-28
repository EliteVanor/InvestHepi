/**
 * V_50: a server that asks nobody outside: pretend news feeds, prices and AI, for the walks that need AI cards while the database refuses.
 *
 *   GROQ_API_KEY=pretend UPSTASH_REDIS_REST_URL=http://127.0.0.1:9 UPSTASH_REDIS_REST_TOKEN=x \
 *     PRETEND_LOG=/tmp/ai.log NODE_OPTIONS="--require $PWD/scripts/walks/pretend.cjs" npx next start -p 3116
 *
 * PRETEND_LOG gets one line for each request to the AI. PRETEND_AI=refuse makes the AI answer 503. PRETEND_CARDS=1 makes it write one card (V_54).
 */
const fs = require("node:fs");

const NEWS = [
  ["VN-Index giảm mạnh cuối phiên, khối ngoại bán ròng cổ phiếu ngân hàng", "Áp lực bán ở nhóm ngân hàng kéo VN-Index giảm sâu trong phiên chiều."],
  ["Ngân hàng Nhà nước giữ nguyên lãi suất điều hành", "Cơ quan này nói tỷ giá vẫn trong tầm kiểm soát."],
  ["Giá vàng miếng quay đầu tăng", "Người mua tìm nơi trú ẩn khi chứng khoán giảm."],
  ["Xuất khẩu thủy sản phục hồi nhờ thị trường Nhật Bản", "Đơn hàng cuối năm tăng trở lại."],
  ["Oil prices slip as OPEC+ weighs more supply", "Traders expect a decision next week."],
  ["Federal Reserve officials signal patience on rate cuts", "Several members want more inflation data."],
  ["Chipmakers lead a rebound on Wall Street", "Buyers returned to technology shares."],
];
const CARDS = [
  [/VN-Index/, "Why the VN-Index fell today", "Bank shares pulled the VN-Index down late in the session.", "Foreign investors sold more bank shares than they bought, and banks weigh the most in the index."],
  [/./, null, "Several outlets reported it.", "It can move prices that readers follow."],
];
const VI = {
  "Several outlets reported it.": "Nhiều báo đã đưa tin này.",
  "It can move prices that readers follow.": "Tin này có thể ảnh hưởng đến giá mà bạn đọc theo dõi.",
  "Bank shares led the day in Vietnam.": "Cổ phiếu ngân hàng dẫn dắt phiên hôm nay ở Việt Nam.",
  "Traders waited for the next word on rates.": "Nhà đầu tư chờ tin mới về lãi suất.",
  "Oil slipped.": "Giá dầu giảm nhẹ.",
  "Why the VN-Index fell today": "Vì sao hôm nay VN-Index giảm",
  "Bank shares pulled the VN-Index down late in the session.": "Cổ phiếu ngân hàng kéo VN-Index đi xuống vào cuối phiên.",
  "Foreign investors sold more bank shares than they bought, and banks weigh the most in the index.": "Nhà đầu tư nước ngoài bán cổ phiếu ngân hàng nhiều hơn mua, và ngân hàng chiếm phần lớn nhất trong chỉ số.",
};
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json" } });

function stories(user, vi) {
  const say = (t) => (vi ? VI[t] ?? t : t);
  const list = [];
  for (const line of user.split("\n")) {
    if (/^S\d+ \(\d+ outlets?/.test(line)) list.push({ n: line.split(" ")[0], ids: [], title: "" });
    const m = line.match(/^\[([^\]]+)\] [^:]*: (.*)$/);
    if (!m || !list.length) continue;
    list.at(-1).ids.push(m[1]);
    list.at(-1).title ||= m[2].split(" | ")[0];
  }
  return {
    big_picture: ["Bank shares led the day in Vietnam.", "Traders waited for the next word on rates.", "Oil slipped."].map(say),
    stories: list.slice(0, Number(process.env.PRETEND_CARDS) || undefined).map((s) => {
      const [, title, what, why] = CARDS.find(([re]) => re.test(s.title));
      return { story: s.n, title: say(title ?? s.title), what: say(what), why: say(why), importance: title ? 5 : 3, markets: [], world: "", past_id: null, different: "", concepts: [], source_ids: s.ids.slice(0, 1) };
    }),
    movers: [],
    watch: ["The next decision on rates."],
  };
}

const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  if (/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url)) return real(input, init);
  if (/api\.groq\.com|generativelanguage/.test(url)) {
    const [system, user] = JSON.parse(String(init.body)).messages.map((m) => m.content);
    const job = system.startsWith("You translate") ? "translate" : system.includes("news explainer") ? "stories" : "other";
    if (process.env.PRETEND_LOG) fs.appendFileSync(process.env.PRETEND_LOG, `${job}\n`);
    if (process.env.PRETEND_AI === "refuse") return json({ error: { message: "over capacity" } }, 503);
    await new Promise((r) => setTimeout(r, 1500));
    const out = job === "stories" ? stories(user, /Vietnamese/.test(system)) : job === "translate" ? JSON.parse(user).map((s) => VI[s] ?? `${s} (bản dịch)`) : {};
    return json({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { total_tokens: 5000 } });
  }
  if (/rss|\.xml|\/feed/.test(url)) {
    const items = NEWS.map(([t, d], i) => `<item><title>${xml(t)}</title><description>${xml(d)}</description><link>https://example.com/${i}?${encodeURIComponent(url).length}</link><pubDate>${new Date(Date.now() - (i + 1) * 600_000).toUTCString()}</pubDate></item>`).join("");
    return new Response(`<?xml version="1.0"?><rss><channel>${items}</channel></rss>`, { status: 200 });
  }
  if (url.includes("entrade.com.vn")) {
    const day = Math.floor(Date.now() / 86_400_000) * 86_400;
    const t = Array.from({ length: 60 }, (_, i) => day - (59 - i) * 86_400);
    const c = t.map((_, i) => (i === 59 ? 1540 : 1560 + (i % 5)));
    return json({ t, o: c, h: c.map((x) => x + 4), l: c.map((x) => x - 4), c, v: t.map(() => 9e8) });
  }
  return new Response("", { status: 404 });
};
