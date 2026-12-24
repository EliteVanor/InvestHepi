"use client";

/** V_39: two companies side by side: both prices from the same start, and the same few facts. Every number is one the companies' own pages show. */
import { useEffect, useState, type PointerEvent } from "react";
import type { ChartData } from "@/lib/chart";
import { sideBySide, type Beside } from "@/lib/stock/compare";
import { stockPath } from "@/lib/stock/path";
import type { StockDay } from "@/lib/stock/lines";
import type { StockWords } from "@/lib/stock/words";
import type { CurrentQuote } from "@/lib/quote-view";
import { langInfo, type LangCode } from "@/lib/languages";
import { exchangeTz } from "@/lib/symbols";
import { dayWords } from "@/lib/vn-day-lines";
import { chartLabel, type ChartSeries } from "@/lib/chart-words";
import { ChartMore } from "./chart-more";
import { PrefsProvider, usePrefs } from "./prefs";
import type { StockWho } from "./stock-page";

type Side = { chart: ChartData | null; day: StockDay | null; quote: CurrentQuote | null };
interface Props {
  a: StockWho;
  b: StockWho;
  lang: LangCode;
  w: StockWords;
}
export function StockCompare(p: Props) {
  return (
    <PrefsProvider lang={p.lang}>
      <Both {...p} />
    </PrefsProvider>
  );
}

const W = 640;
const H = 220;

function Both({ a, b, lang, w }: Props) {
  const { t, api, ready } = usePrefs();
  const [got, setGot] = useState<[Side, Side] | null>(null);
  useEffect(() => {
    let live = true;
    const side = async (s: string): Promise<Side> => {
      const [chart, day] = await Promise.all([api<ChartData>(`/api/chart?symbol=${encodeURIComponent(s)}&range=6mo`).catch(() => null), api<StockDay>(`/api/stock?symbol=${encodeURIComponent(s)}`).catch(() => null)]);
      return { chart, day, quote: (chart as { quote?: CurrentQuote | null } | null)?.quote ?? null };
    };
    Promise.all([side(a.symbol), side(b.symbol)]).then((x) => live && setGot(x));
    return () => {
      live = false;
    };
  }, [api, a.symbol, b.symbol]);
  const f = dayWords(t, lang);
  const stop = (
    <p className="sp-screen">
      <a href={stockPath(a.symbol, lang)}>{a.name}</a> · <a href={stockPath(b.symbol, lang)}>{b.name}</a>
    </p>
  );
  if (!ready || !got)
    return (
      <>
        <h2>{a.name} · {b.name}</h2>
        <p className="muted" role="status">{w.loading}</p>
        <div className="skeleton st-wait" />
      </>
    );
  const [x, y] = got;
  const lines = x.chart && y.chart && !x.chart.proxy && !y.chart.proxy ? sideBySide(x.chart.bars, exchangeTz(a.symbol), y.chart.bars, exchangeTz(b.symbol)) : null;
  const move = (n?: number | null) => (n == null ? "–" : new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(n / 100));
  const times = (n?: number) => (n == null ? "–" : new Intl.NumberFormat(langInfo(lang).locale, { maximumFractionDigits: 1 }).format(n));
  const rows: [string, string, string][] = [
    [w.about, a.business ?? "–", b.business ?? "–"],
    [w.today, move(x.day?.price?.pct), move(y.day?.price?.pct)],
    [w.week5, move(x.quote?.changes?.["5d"]), move(y.quote?.changes?.["5d"])],
    [w.month1, move(x.quote?.changes?.["1mo"]), move(y.quote?.changes?.["1mo"])],
    [w.cap, x.day?.ratios?.cap ? f.dong(x.day.ratios.cap) : "–", y.day?.ratios?.cap ? f.dong(y.day.ratios.cap) : "–"],
    [w.pe, times(x.day?.ratios?.pe), times(y.day?.ratios?.pe)],
    [w.pb, times(x.day?.ratios?.pb), times(y.day?.ratios?.pb)],
  ];
  const sources = [...new Set([x.day?.price?.source, y.day?.price?.source, x.day?.ratios || y.day?.ratios ? "VNDirect" : undefined].filter(Boolean))].join(", ");
  return (
    <>
      <h2>{a.name} · {b.name}</h2>
      {lines ? <Lines d={lines} a={a.name} b={b.name} lang={lang} w={w} /> : <p className="sp-note">{w.compareNone}</p>}
      <table className="st-table">
        <thead>
          <tr>
            <td />
            <th scope="col">{a.name}</th>
            <th scope="col">{b.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .filter(([, p, q]) => p !== "–" || q !== "–")
            .map(([k, p, q]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td className="num">{p}</td>
                <td className="num">{q}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <p>{w.ratioNote}</p>
      {(a.vn ? 1 : 0) + (b.vn ? 1 : 0) < 2 && <p className="day-src">{w.noRatios}</p>}
      {sources && <p className="day-src">{w.source.replace("{s}", sources)}</p>}
      {stop}
    </>
  );
}

/** Two lines on one scale. Named by their legend and dashes, never by color alone. */
function Lines({ d, a, b, lang, w }: { d: Beside; a: string; b: string; lang: LangCode; w: StockWords }) {
  const { t } = usePrefs();
  const [at, setAt] = useState(d.days.length - 1);
  const all = [...d.a, ...d.b];
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  const y = (v: number) => 8 + ((hi - v) / (hi - lo || 1)) * (H - 16);
  const x = (i: number) => (i / (d.days.length - 1)) * W;
  const path = (v: number[]) => "M" + v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" L");
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(d.days.length - 1, Math.round(((e.clientX - box.left) / box.width) * (d.days.length - 1)))));
  };
  const num = (n: number) => new Intl.NumberFormat(langInfo(lang).locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
  const dayOf = (d: string) => new Intl.DateTimeFormat(langInfo(lang).locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  const title = w.compareChart.replace("{n}", String(d.days.length));
  const told: ChartSeries[] = ([[a, d.a], [b, d.b]] as const).map(([name, v]) => ({ name, step: "day", percent: true, points: v.map((n, i) => ({ when: dayOf(d.days[i]), value: n, text: num(n) })) }));
  return (
    <figure className="st-two">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={chartLabel(t, lang, title, told)} onPointerMove={pick} onPointerDown={pick}>
        <line className="base" x1={0} x2={W} y1={y(100)} y2={y(100)} />
        <line className="at" x1={x(at)} x2={x(at)} y1={0} y2={H} />
        <path className="one" d={path(d.a)} />
        <path className="two" d={path(d.b)} />
      </svg>
      <p className="st-key">
        <span>{dayOf(d.days[at])}</span>
        <span>
          <i className="one" /> {a} <b className="num">{num(d.a[at])}</b>
        </span>
        <span>
          <i className="two" /> {b} <b className="num">{num(d.b[at])}</b>
        </span>
      </p>
      <ChartMore title={title} series={told} />
    </figure>
  );
}
