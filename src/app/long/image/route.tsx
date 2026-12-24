/** The picture of "The long view" for chat apps and for sending on: the line, the change and the worst fall, from the same sums as the page. No amount of money is in its address: the monthly plan is told per 100. */
import { ImageResponse } from "next/og";
import { ShareFrame } from "@/components/share-frame";
import { isLang, type LangCode } from "@/lib/languages";
import { plan, thin } from "@/lib/long/math";
import { longSeries } from "@/lib/long/read";
import { isLongId, isMoney, isPeriod, isStart, LONG } from "@/lib/long/series";
import { longFormat, longView, moneyName, rowsOf } from "@/lib/long/view";
import { fill, LONG_WORDS } from "@/lib/long/words";
import { priceLimited } from "@/lib/ratelimit";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const W = 1056;
const H = 210;

export async function GET(req: Request) {
  const limited = priceLimited(req);
  if (limited) return limited;
  const q = new URL(req.url).searchParams;
  const lang = pageLang({ lang: q.get("lang") ?? undefined }, null);
  const [i, y, money, from] = [q.get("i"), q.get("y"), q.get("in"), q.get("from")];
  const id = isLongId(i) ? i : lang === "vi" ? "vnindex" : "sp500";
  const cash = LONG[id].dollars && isMoney(money) ? money : LONG[id].cash;
  const other = LONG[id].dollars && isMoney(money) && money !== "USD" ? money : null;
  const [r, rate] = publicReading() ? await Promise.all([longSeries(id), other ? longSeries(`rate-${other}`) : null]) : [null, null];
  const all = r && (!other || rate) ? rowsOf(r, { rate }) : null;
  const v = all && longView(all, isPeriod(y) ? y : "10");
  // No numbers right now: the site's own preview, kept only by this one reader.
  if (!all || !v?.growth) return Response.redirect(new URL("/opengraph-image", req.url), 302);
  const w = LONG_WORDS[lang];
  const f = longFormat(lang, id, cash);
  const [a, b] = [v.rows[0][0], v.rows.at(-1)![0]];
  const line = thin(v.rows, 300);
  const vals = line.map(([, x]) => x);
  const [lo, hi] = [Math.min(...vals), Math.max(...vals)];
  const s = (x: number) => (hi / lo > 5 ? Math.log(x) : x);
  const [t0, t1] = [Date.parse(a), Date.parse(b)];
  const path = "M" + line.map(([d, x]) => `${(((Date.parse(d) - t0) / (t1 - t0)) * W).toFixed(1)} ${(6 + ((s(hi) - s(x)) / (s(hi) - s(lo) || 1)) * (H - 12)).toFixed(1)}`).join(" L");
  const p = isStart(from) && LONG[id].save ? plan(all, from, 100) : null;
  const worst = v.falls[0];
  const under = p ? fill(w.hundred, { d: f.month(`${from}-01`), n: f.value(Math.round((p.value / p.paid) * 100)) }) : worst ? `${w.worstFall}: ${f.signed(worst.pct)} (${f.month(worst.peak)} – ${f.month(worst.low)})` : w.noFalls;
  return new ImageResponse(
    (
      <ShareFrame lang={lang} right={`${f.month(a)} – ${f.month(b)}`} foot={[w.advice, LONG[id].source]}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 60, letterSpacing: -1 }}>
            <div style={{ display: "flex" }}>{w.name[id]}{other ? ` (${moneyName(other, lang)})` : ""}</div>
            <div style={{ display: "flex", color: v.growth.pct < 0 ? "#ff6961" : "#5ddb7f" }}>{f.signed(v.growth.pct)}</div>
          </div>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            <path d={path} fill="none" stroke="#5e9bff" strokeWidth="4" strokeLinejoin="round" />
          </svg>
          <div style={{ display: "flex", fontSize: 32, lineHeight: 1.3, color: "#c7c7cc" }}>{under}</div>
        </div>
      </ShareFrame>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=21600" } },
  );
}
