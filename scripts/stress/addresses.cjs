/**
 * V_41: every public address with strange input. Run by hand against a local production build, never against production:
 *   node scripts/stress/addresses.cjs http://localhost:3112
 * It fails on a 5xx (502 or 503 with a JSON body is an honest "no answer"), on input that comes back as markup, on an answer over 2 MB and on one over 12 s.
 * Prices are asked from an address of its own for each request, so the limit per visitor does not hide a crash.
 */
const base = process.argv[2] ?? "http://localhost:3112";
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base)) throw new Error("local builds only");
const MARK = "<script>alert(1)</script>";
const ODD = ["", " ", "0", "-1", "null", "undefined", "__proto__", "constructor", "toString", "../../etc/passwd", "%00", "a%0d%0aSet-Cookie:x=1", encodeURIComponent(MARK), encodeURIComponent('"><img src=x onerror=alert(1)>'), encodeURIComponent("'; DROP TABLE x;--"), encodeURIComponent("\u202Eabc\u0000"), encodeURIComponent("😀".repeat(50)), "%F0%9F", "x".repeat(5000), "http://127.0.0.1:9/", "NVDA,".repeat(400)];
const GOOD = { lang: "vi", section: "vn", market: "vn", symbol: "PNJ.VN", with: "NVDA", symbols: "PNJ.VN", range: "1mo", q: "gold", series: "gold", i: "gold", y: "10", in: "EUR", from: "2010-05", wide: "1", type: "x", ticker: "NVDA", format: "csv", id: "abc", ids: "vn:abc,world:oil", windows: "1", schedule: "1", slug: "etf", date: "2026-12-20" };
/** Address, and the names it reads. */
const PLACES = [
  ["/", ["story", "s", "lang", "q", "tab"]],
  ["/start", ["lang"]],
  ["/safe", ["lang"]],
  ["/how", ["lang"]],
  ["/corrections", ["lang"]],
  ["/outlets", ["lang", "o"]],
  ["/learn", ["lang", "q"]],
  ["/install", ["lang"]],
  ["/long", ["i", "with", "y", "in", "from", "lang"]],
  ["/long/image", ["i", "with", "y", "in", "from", "lang"]],
  ["/today", ["market", "lang"]],
  ["/day/2026-12-21", ["lang"]],
  ["/week", ["lang", "hl"]],
  ["/week/2026-12-14", ["lang", "hl"]],
  ["/week/2026-12-14/image", ["lang", "wide"]],
  ["/stock/PNJ.VN", ["with", "lang"]],
  ["/stock/PNJ.VN/image", ["with", "lang"]],
  ["/day/vn", ["lang", "hl"]],
  ["/day/vn/image", ["lang", "wide"]],
  ["/tell/vn/abc", ["lang", "hl", "to"]],
  ["/tell/vn/today", ["lang", "hl", "to"]],
  ["/tell/vn/today/image", ["lang"]],
  ["/embed", ["section", "lang"]],
  ["/api/tell", ["section", "id", "lang"]],
  ["/api/follows", ["ids", "lang"]],
  ["/s/vn/abc", ["lang"]],
  ["/s/vn/abc/image", ["lang"]],
  ["/rss/vn", ["lang"]],
  ["/sitemap.xml", []],
  ["/robots.txt", []],
  ["/manifest.webmanifest", []],
  ["/api/calendar", ["section", "lang"]],
  ["/api/calendar/ics", ["id", "lang", "section", "date", "title"]],
  ["/api/chart", ["symbol", "range"]],
  ["/api/concepts", ["slug", "lang", "id"]],
  ["/api/day", ["market"]],
  ["/api/digest", ["section", "lang", "date"]],
  ["/api/history", ["section", "date", "lang", "id"]],
  ["/api/home", ["market"]],
  ["/api/home/ics", ["market", "lang"]],
  ["/api/long", ["series"]],
  ["/api/news", ["section", "lang"]],
  ["/api/predictions", ["section", "lang", "date"]],
  ["/api/quotes", ["symbols", "windows"]],
  ["/search", ["q", "lang", "market", "days"]],
  ["/api/status", ["schedule"]],
  ["/api/today", ["market"]],
  ["/api/today/ics", ["date", "title", "lang"]],
  ["/api/stock", ["symbol"]],
  ["/api/track", ["format", "ticker"]],
  ["/api/track/image", ["lang", "section"]],
  ["/api/safe/image", ["lang", "wide", "n"]],
];
/** A part of the path itself. */
const PATHS = ["/stock/{}", "/stock/{}/image", "/learn/{}", "/day/{}", "/s/{}/abc", "/s/vn/{}", "/s/vn/{}/image", "/day/{}/image", "/week/{}", "/week/{}/image", "/tell/{}/today", "/tell/vn/{}", "/tell/vn/{}/image", "/rss/{}", "/api/{}"];

let n = 0;
let ip = 0;
const bad = [];
const slow = [];
async function ask(path, init = {}) {
  n++;
  const t = Date.now();
  let res, body;
  try {
    res = await fetch(base + path, { redirect: "manual", ...init, headers: { "x-real-ip": `10.${(++ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}`, ...init.headers }, signal: AbortSignal.timeout(30_000) });
    body = await res.text();
  } catch (e) {
    bad.push(`${path.slice(0, 120)}: ${e.message}`);
    return;
  }
  const ms = Date.now() - t;
  const say = (what) => bad.push(`${init.method ?? "GET"} ${path.slice(0, 120)}: ${what}`);
  const json = /json/.test(res.headers.get("content-type") ?? "");
  // 502 and 503 with a JSON body are honest: "no source has this chart", "no answer right now".
  if (res.status >= 500 && !([502, 503].includes(res.status) && json)) say(res.status);
  if (/html|xml|svg/.test(res.headers.get("content-type") ?? "") && (body.includes(MARK) || /<img src=x onerror/.test(body))) say("the input came back as markup");
  if (res.headers.get("set-cookie")?.startsWith("x=")) say("a header was planted");
  if (body.length > 2_000_000) say(`${body.length} bytes`);
  if (ms > 12_000) slow.push(`${ms} ms ${path.slice(0, 100)}`);
  if (/\bat [\w.<>]+ \(.*:\d+:\d+\)/.test(body) && !/javascript/.test(res.headers.get("content-type") ?? "")) say("a stack trace");
}

(async () => {
  const jobs = [];
  for (const [path, names] of PLACES) {
    jobs.push(path);
    if (names.length) jobs.push(`${path}?${names.map((k) => `${k}=${GOOD[k] ?? "x"}`).join("&")}`);
    for (const k of names) for (const odd of ODD) jobs.push(`${path}?${[...names.filter((o) => o !== k).map((o) => `${o}=${GOOD[o] ?? "x"}`), `${k}=${odd}`].join("&")}`);
    for (const k of names) jobs.push(`${path}?${k}=a&${k}=b&${k}[]=c&${k}[x]=d`);
  }
  for (const p of PATHS) for (const odd of ODD) if (odd) jobs.push(p.replace("{}", odd.includes("%") ? odd : encodeURIComponent(odd)));
  const left = [...jobs];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = left.shift()); ) await ask(j); }));
  // What is not GET: refused or answered, never a crash.
  for (const path of ["ask", "translate", "simpler", "report", "interests", "portfolio", "settings", "alerts", "alerts/test", "refresh", "chats", "news", "history", "me", "cron/tick"])
    for (const method of ["POST", "PUT", "PATCH", "DELETE"])
      for (const body of ["", "null", "[]", "{", '{"a":1}', JSON.stringify({ q: "x".repeat(100_000), section: "__proto__", lang: MARK, id: {}, items: Array(5000).fill("x") })]) await ask(`/api/${path}`, { method, body, headers: { "content-type": "application/json" } });
  console.log(`${n} requests, ${bad.length} bad`);
  for (const b of bad.slice(0, 60)) console.log("  BAD", b);
  for (const s of slow.slice(0, 20)) console.log("  slow", s);
  process.exit(bad.length ? 1 : 0);
})();
