/**
 * V_38: the numbers and headlines of one home market, read when somebody asks for that market and shared by everybody who
 * does (dayReader here, the CDN in front). So a market nobody chose costs nothing, and the headlines cost no Redis command.
 *
 * Headlines: only publishers whose feed may stand on a public, free site as title, source and link. Checked Dec 22 2026:
 *  - BBC (its business and India pages, its Japanese, Korean and Chinese services): a host production already reads.
 *  - tagesschau.de: free for non-commercial sites with the source named and every headline linked, nothing archived (its
 *    terms as quoted by others; the page itself could not be opened from the build sandbox).
 *  - Left out: Google News ("personal feed reader ... any other use is expressly prohibited", in the feed itself), Yahoo
 *    Japan (forbids use on sites), GDELT (one answer in three, with recipes under "stock market"). For France and Spain no
 *    feed with clear terms was found: they show prices only and the page says so.
 */
import { SECTION_FEEDS, type Feed } from "./config";
import { dayReader, inTime } from "./day-parts";
import type { HomeId } from "./home-id";
import type { HomeDay, HomeNews, HomePart, MoveContext } from "./home-lines";
import { HOME_MARKETS } from "./home-markets";
import { daysLike } from "./long/days-like";
import { isMoneyNews } from "./money-news";
import { sessionState } from "./quote-view";
import { readFeed, FeedRefused } from "./news";
import { currentQuotes, type CurrentQuote } from "./quote";
import { steadyMove } from "./reading";
import type { Quote } from "./types";
import { vndirectDaily } from "./vnmarket";
import { worldDaily } from "./worldmarket";

/** `general`: all of a country's news, so only what is about money is kept. */
type HomeFeed = Feed & { lang: string; general?: true };
const bbc = (path: string, outlet: string, lang: string, general?: true): HomeFeed => ({ name: outlet, outlet, url: `https://feeds.bbci.co.uk/${path}/rss.xml`, lang, general });
const have = (section: "us" | "vn", name: string, lang: string): HomeFeed => ({ ...SECTION_FEEDS[section].find((f) => f.name === name)!, lang });
export const HOME_FEEDS: Partial<Record<HomeId, HomeFeed[]>> = {
  vn: [have("vn", "VnExpress Kinh doanh", "vi"), have("vn", "CafeF Chứng khoán", "vi")],
  us: [have("us", "CNBC Economy", "en"), have("us", "NPR Business", "en")],
  jp: [bbc("japanese", "BBC News Japan", "ja", true)],
  kr: [bbc("korean", "BBC News 코리아", "ko", true)],
  cn: [bbc("zhongwen/simp", "BBC News 中文", "zh-Hans", true)],
  hk: [bbc("zhongwen/trad", "BBC News 中文", "zh-Hant", true)],
  de: [{ name: "tagesschau.de", outlet: "tagesschau.de", url: "https://www.tagesschau.de/wirtschaft/index~rss2.xml", lang: "de" }],
  gb: [bbc("news/business", "BBC", "en")],
  in: [bbc("news/world/asia/india", "BBC", "en", true)],
};

const NEWS_MS = 15 * 60_000;
const NEWS_FEED_MS = 3500;
const REST_MS = 30 * 60_000;
export const HOME_NEWS = 6;
const TOO_OLD_MS = 48 * 3600_000;
/** Per address in this instance: what it last said, and when it may be asked again. */
const feeds = new Map<string, { until: number; items: HomeNews[]; ok: boolean }>();

/** BBC's simplified Chinese feed answers in traditional characters (Dec 22 2026): the title is marked as what it is, the link goes to the simplified page. */
const inScript = (link: string, lang: string) => (lang === "zh-Hans" && /\/trad(?=$|\?)/.test(link) ? { link: link.replace(/\/trad(?=$|\?)/, "/simp"), lang: "zh-Hant" } : { link, lang });

async function feedNews(f: HomeFeed, now: number): Promise<HomeNews[]> {
  const had = feeds.get(f.url);
  if (had && now < had.until) return had.items;
  try {
    const items = (await readFeed(f, NEWS_FEED_MS)).filter((i) => i.link && !i.undated).filter((i) => !f.general || isMoneyNews(i.title, f.lang)).map((i) => ({ title: i.title, source: f.outlet ?? f.name, at: i.publishedAt, ...inScript(i.link, f.lang) }));
    feeds.set(f.url, { until: now + NEWS_MS, items, ok: true });
    return items;
  } catch (e) {
    // A refusal rests the address (longer when it says so); any other failure is asked again after a minute. The last good list stands in.
    const items = had?.items ?? [];
    feeds.set(f.url, { until: now + (e instanceof FeedRefused ? Math.max(REST_MS, e.retryAfterMs) : 60_000), items, ok: false });
    return items;
  }
}

/** The publishers' own order (their most important first), one from each in turn, nothing older than two days, no title twice. */
export function mixNews(lists: HomeNews[][], now: number): HomeNews[] {
  const fresh = lists.map((l) => l.filter((n) => now - Date.parse(n.at) < TOO_OLD_MS));
  const seen = new Set<string>();
  return Array.from({ length: Math.max(0, ...fresh.map((l) => l.length)) }, (_, i) => fresh.flatMap((l) => l[i] ?? []))
    .flat()
    .filter((n) => !seen.has(n.title) && seen.add(n.title))
    .slice(0, HOME_NEWS);
}

const MIN_DAYS = 15;
/** Today's move beside the days before it; null with too few days to say. */
export function moveContext(q: CurrentQuote, closes: [string, number][]): MoveContext | null {
  const steady = steadyMove({ ...(q as unknown as Quote), stale: false, history: closes });
  if (steady) return { k: steady.within, n: steady.days, usual: steady.usual };
  const before = closes.filter(([d]) => d < q.session).map(([, c]) => c);
  const moves = before.slice(1).map((c, i) => Math.abs((c / before[i] - 1) * 100));
  const k = moves.filter((m) => m < Math.abs(q.changePct)).length;
  // "Bigger than on 3 of 22 days" would be true and say nothing.
  return moves.length < MIN_DAYS || k < moves.length * 0.75 ? null : { k, n: moves.length };
}

/** A rate equal to the day before in every digit is the table not updated yet (the pound on Dec 21 2026): the older date is the true one. Vietcombank's dong rate does stand still. */
export function withoutRepeats(symbol: string, rows: [string, number][]): [string, number][] {
  let end = rows.length;
  if (symbol !== "VND=X") while (end > 1 && rows[end - 1][1] === rows[end - 2][1]) end--;
  return rows.slice(0, end);
}

const SOURCE: Record<string, string> = { yahoo: "Yahoo", nasdaq: "Nasdaq", dnse: "DNSE", vietcap: "Vietcap", vndirect: "VNDirect", "vndirect-world": "VNDirect", eastmoney: "Eastmoney", finnhub: "Finnhub" };
const sourceName = (s: string) => SOURCE[s] ?? s;

const dateOf = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
const DAYS = 45;
const QUOTES_MS = 5000;
const TOO_OLD_RATE_MS = 12 * 86_400_000;

async function readHome(id: HomeId, now: Date): Promise<HomeDay> {
  const m = HOME_MARKETS[id];
  const symbols = m.companies.map(([s]) => s);
  const feedsHere = HOME_FEEDS[id] ?? [];
  const [quotes, daily, news] = await Promise.all([
    // Apart, with a limit: with Yahoo and Eastmoney refusing, the KOSPI once took 13 seconds (production, Dec 22 2026).
    Promise.all([[m.index], symbols].map((list) => inTime(currentQuotes(list, { now }), QUOTES_MS))).then((l) => l.flatMap((x) => x ?? [])),
    // The index's own closes and the currency, one cached read per table.
    Promise.all([
      (id === "vn" ? vndirectDaily([m.index], DAYS) : worldDaily([m.index], DAYS)).catch(() => new Map<string, { t: number; c: number }[]>()),
      (m.money ? worldDaily([m.money.symbol], DAYS) : Promise.resolve(new Map())).catch(() => new Map()),
    ]).then((ms) => new Map(ms.flatMap((x) => [...x].map(([s, bars]) => [s, bars.map((b: { t: number; c: number }) => [dateOf(b.t), b.c] as [string, number])] as const)))),
    Promise.all(feedsHere.map((f) => feedNews(f, now.getTime()))).then((l) => mixNews(l, now.getTime())),
  ]);
  const out: HomeDay = { market: id, at: now.toISOString(), missing: [] };
  const lost = (p: HomePart) => void out.missing.push(p);
  // An ETF's price is not the index's level, and an estimate is not a reading: neither is an answer here.
  const q = quotes.find((x) => x.symbol === m.index && x.basis === "level");
  if (q) {
    const live = q.intraday && q.state === "open";
    const context = live ? null : moveContext(q, daily.get(m.index) ?? []);
    const like = await daysLike(m.index, q.session, q.changePct);
    out.index = { symbol: m.index, price: q.price, changePct: q.changePct, session: q.session, live, source: sourceName(q.source), ...(context ? { context } : {}), ...(like ? { like } : {}) };
  } else {
    // No quote in time: the last daily close, with its own date.
    const [prev, last] = (daily.get(m.index) ?? []).slice(-2);
    if (last && now.getTime() - Date.parse(last[0]) < TOO_OLD_RATE_MS) out.index = { symbol: m.index, price: last[1], changePct: (last[1] / prev[1] - 1) * 100, session: last[0], live: false, source: sourceName(id === "vn" ? "vndirect" : "vndirect-world") };
    else lost("index");
  }
  if (m.money) {
    const [prev, last] = withoutRepeats(m.money.symbol, daily.get(m.money.symbol) ?? []).slice(-2);
    if (last && now.getTime() - Date.parse(last[0]) < TOO_OLD_RATE_MS) out.money = { value: last[1], changePct: (last[1] / prev[1] - 1) * 100, date: last[0], source: sourceName("vndirect-world") };
    else lost("money");
  }
  const firms = m.companies.flatMap(([symbol, name]) => {
    const c = quotes.find((x) => x.symbol === symbol);
    return c && !c.stale ? [{ symbol, name, changePct: c.changePct, session: c.session }] : [];
  });
  // Moves of different days side by side would compare nothing: only the newest day's.
  const day = firms.map((c) => c.session).sort().at(-1);
  if (firms.length) {
    out.companies = firms.filter((c) => c.session === day);
    out.companiesFrom = [...new Set(out.companies.map((c) => sourceName(quotes.find((x) => x.symbol === c.symbol)!.source)))].join(", ");
  }
  else lost("companies");
  // An empty list: the feeds answered, and none of it is about money.
  if (news.length || (feedsHere.length && feedsHere.every((f) => feeds.get(f.url)?.ok))) out.news = news;
  else if (feedsHere.length) lost("news");
  return out;
}

const OPEN_MS = 5 * 60_000;
const SHUT_MS = 15 * 60_000;
const readers = new Map<HomeId, ReturnType<typeof dayReader<HomeDay>>>();
export function homeDay(id: HomeId, now = new Date()): Promise<HomeDay> {
  let r = readers.get(id);
  if (!r) readers.set(id, (r = dayReader<HomeDay>((at) => (sessionState(HOME_MARKETS[id].index, at) === "open" ? OPEN_MS : SHUT_MS), (at) => readHome(id, at))));
  return r.get(now);
}
/** Tests only. */
export const clearHomeDay = () => {
  readers.clear();
  feeds.clear();
};
