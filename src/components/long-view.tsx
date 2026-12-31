"use client";

/** V_40: "The long view": one index, gold or the dollar over years, its worst falls, the same amount every month, and a second one beside it. Every sum is made on the device from the values it shows. */
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { SOON_MS } from "@/lib/ask-again";
import { langInfo, type LangCode } from "@/lib/languages";
import { belowPeak, byYear, falls, growth, plan, runningYear, savings, since, stay, thin, together, type Fall, type Row } from "@/lib/long/math";
import { longAsk, type LongAsk, FIRST_AMOUNT, isMoney, LONG, LONG_IDS, longPath, MONEYS, type LongId, type LongReply, type Money, type Period, type RateId } from "@/lib/long/series";
import { longFormat, longView, moneyName, rowsOf, type LongFormat } from "@/lib/long/view";
import { fill, type LongWords } from "@/lib/long/words";
import { noAnswer, saveLong, savedLong } from "@/lib/offline";
import { readNumber } from "./fee-calc";
import { oneStop } from "@/lib/one-stop";
import { chartLabel, stepOf, type ChartSeries } from "@/lib/chart-words";
import { ChartMore } from "./chart-more";
import { PrefsProvider, usePrefs } from "./prefs";
import { moveTone } from "@/lib/format";
import { dateFmt, numFmt } from "@/lib/intl";

type Got = { reply: LongReply; saved?: true } | "failed";

/** One read per series and visit, and new tries after a failure (V_55). Without a network, the copy this device kept. */
function useSeries(ids: (LongId | RateId | null)[]): Record<string, Got | undefined> {
  const [got, setGot] = useState<Record<string, Got>>({});
  const asked = useRef(new Set<string>());
  const retry = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const waiting = retry.current;
    return () => waiting.forEach(clearTimeout);
  }, []);
  const want = ids.filter((x): x is LongId | RateId => !!x && !got[x]).join(",");
  useEffect(() => {
    const ask = (id: string, again: number): void => {
      const done = (g: Got) => setGot((had) => ({ ...had, [id]: g }));
      fetch(`/api/long?series=${id}`)
        .then(async (r) => {
          if (!r.ok) throw new Error(String(r.status));
          const reply = (await r.json()) as LongReply;
          void saveLong(id, reply);
          done({ reply });
        })
        .catch(async (e) => {
          const reply = noAnswer(e) ? await savedLong<LongReply>(id) : null;
          done(reply ? { reply, saved: true } : "failed");
          if (!reply && again < 10 * SOON_MS) retry.current.add(setTimeout(() => ask(id, again * 2), again)); // 20 s, 40, 80, 160
        });
    };
    for (const id of want ? want.split(",") : []) {
      if (asked.current.has(id)) continue; // the first of two answers must not ask for the second one again
      asked.current.add(id);
      ask(id, SOON_MS);
    }
  }, [want]);
  return got;
}
const ok = (g: Got | undefined) => (g && g !== "failed" ? g : null);

interface PageProps {
  ask: LongAsk;
  lang: LangCode;
  w: LongWords;
  children?: ReactNode;
}
export function LongPage(p: PageProps) {
  return (
    <PrefsProvider lang={p.lang}>
      <View {...p} />
    </PrefsProvider>
  );
}

function View({ ask, lang, w, children }: PageProps) {
  const [at, setAt] = useState(ask);
  // Without a network the page is the copy the device kept, made for other choices: the address knows which ones the reader wants.
  useEffect(() => {
    const now = longAsk(Object.fromEntries(new URLSearchParams(window.location.search)), lang);
    setAt((had) => (longPath({ ...now, lang }) === longPath({ ...had, lang }) ? had : now));
  }, [lang]);
  const [dividends, setDividends] = useState(false);
  const [real, setReal] = useState(false);
  const change = (o: Partial<LongAsk>) => {
    const next = { ...at, ...o };
    if (next.beside === next.i) next.beside = null;
    setAt(next);
    window.history.replaceState(null, "", longPath({ lang, ...next, money: LONG[next.i].dollars ? next.money : undefined }));
  };
  const meta = LONG[at.i];
  const rateOf = (id: LongId | null): RateId | null => (id && LONG[id].dollars && at.money !== "USD" ? `rate-${at.money}` : null);
  // US prices belong to dollars. They come with the S&P 500's own file.
  const inReal = real && !!meta.dollars && at.money === "USD";
  const got = useSeries([at.i, at.beside, rateOf(at.i) ?? rateOf(at.beside), inReal ? "sp500" : null]);
  const rowsFor = (id: LongId | null): Row[] | null => {
    if (!id) return null;
    const r = ok(got[id]);
    const need = rateOf(id);
    const rate = need && ok(got[need]);
    const prices = inReal && LONG[id].dollars ? ok(got.sp500) : null;
    if (!r || (need && !rate) || (inReal && LONG[id].dollars && !prices)) return null;
    return rowsOf(r.reply, { dividends: dividends && id === at.i, rate: rate ? rate.reply : null, prices: prices?.reply });
  };
  const all = useMemo(() => rowsFor(at.i), [got, at.i, at.money, dividends, inReal]); // eslint-disable-line react-hooks/exhaustive-deps
  const second = useMemo(() => rowsFor(at.beside), [got, at.beside, at.money, inReal]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = useMemo(() => (all ? longView(all, at.y) : null), [all, at.y]);
  const failed = (id: LongId | null) => !!id && [id, rateOf(id), inReal ? ("sp500" as const) : null].some((x) => x && got[x] === "failed");
  const cash = meta.dollars ? at.money : meta.cash;
  const f = longFormat(lang, at.i, cash);
  const saved = [at.i, at.beside].map((x) => x && ok(got[x])).find((g) => g && g.saved);
  const { locale } = langInfo(lang);
  return (
    <>
      <div className="lg-pick sp-screen">
        <Choice label={w.pick} value={at.i} on={(v) => change({ i: v as LongId, start: null })} options={LONG_IDS.map((x) => [x, w.name[x]])} />
        <Choice label={w.beside} value={at.beside ?? ""} on={(v) => change({ beside: (v || null) as LongId | null })} options={[["", w.nothing], ...LONG_IDS.filter((x) => x !== at.i).map((x): [string, string] => [x, w.name[x]])]} />
        {(meta.dollars || (at.beside && LONG[at.beside].dollars)) && <Choice label={w.money} value={at.money} on={(v) => isMoney(v) && change({ money: v })} options={MONEYS.map((m) => [m, moneyName(m, lang)])} />}
      </div>
      {view && (
        <fieldset className="lg-periods sp-screen">
          <legend>{w.period}</legend>
          {view.periods.map((p) => (
            <button key={p} type="button" className={`pill-btn${view.period === p ? " active" : ""}`} aria-pressed={view.period === p} onClick={() => change({ y: p })}>
              {w.y[p]}
            </button>
          ))}
        </fieldset>
      )}
      {saved && <p className="sp-note">{fill(w.saved, { d: dateFmt(locale, { dateStyle: "medium" }).format(new Date(saved.reply.at)) })}</p>}
      {(failed(at.i) || failed(at.beside)) && <p className="sp-note" role="status">{w.failed}</p>}
      {!view && !failed(at.i) && (
        <>
          <p className="muted" role="status">{w.loading}</p>
          <div className="skeleton lg-wait" />
        </>
      )}
      {view && all && (
        <>
          <section aria-labelledby="lg-main">
            <h2 id="lg-main">{w.name[at.i]}</h2>
            <Said rows={view.rows} all={all} f={f} w={w} />
            <Chart lang={lang} rows={view.rows} falls={view.falls.slice(0, 3)} f={f} w={w} name={w.name[at.i]} />
            {meta.dollars && ok(got[at.i])?.reply.div && (
              <label className="lg-check sp-screen">
                <input type="checkbox" checked={dividends} onChange={(e) => setDividends(e.target.checked)} /> <span>{w.dividends}</span>
              </label>
            )}
            {meta.dollars && at.money === "USD" && (
              <label className="lg-check sp-screen">
                <input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} /> <span>{w.real}</span>
              </label>
            )}
            {(dividends && ok(got[at.i])?.reply.div ? [w.dividendsNote] : []).concat(inReal ? [w.realNote] : []).map((note) => (
              <p key={note} className="day-src">
                {note}
              </p>
            ))}
            <p className="day-src">
              {whatOf(at.i, w)} {fill(w.begins, { d: f.date(all[0][0]) })} <Source id={at.i} last={f.date(all.at(-1)![0])} w={w} /> {rateOf(at.i) && w.rates}
            </p>
          </section>
          <Falls list={view.falls} f={f} w={w} />
          {at.beside && second && <Pair a={at.i} b={at.beside} rows={view.rows} other={second} start={view.rows[0][0]} money={at.money} lang={lang} w={w} />}
          <Stays rows={all} f={f} w={w} />
          <Years rows={all} from={view.rows[0][0]} f={f} w={w} />
          {meta.save && <Monthly key={`${at.i}${cash}`} rows={all} from={view.rows[0][0].slice(0, 7)} start={at.start} onStart={(start) => change({ start })} cash={cash} real={inReal} f={f} lang={lang} w={w} />}
        </>
      )}
      {children}
    </>
  );
}

const whatOf = (id: LongId, w: LongWords) => (id in w.what ? w.what[id as keyof LongWords["what"]] : w.what.index);

function Choice({ label, value, on, options }: { label: string; value: string; on: (v: string) => void; options: [string, string][] }) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(e) => on(e.target.value)}>
        {options.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}

function Source({ id, last, w }: { id: LongId; last: string; w: LongWords }) {
  const [before, after] = oneStop(w.source.replace("{d}", last)).split("{s}");
  return (
    <>
      {before}
      <a href={LONG[id].url} target="_blank" rel="noreferrer">
        {LONG[id].source}
      </a>
      {after}
    </>
  );
}

function Said({ rows, all, f, w }: { rows: Row[]; all: Row[]; f: LongFormat; w: LongWords }) {
  const g = growth(rows);
  const top = belowPeak(all);
  if (!g || !top) return null;
  const vars = { a: f.date(rows[0][0]), b: f.date(rows.at(-1)![0]), p: f.pct(Math.abs(g.pct)) };
  return (
    <p className="lg-said">
      {fill(Math.abs(g.pct) < 0.5 ? w.same : g.pct > 0 ? w.rose : w.fell, vars)} {g.yearly != null && fill(w.yearly, { p: f.signed(g.yearly, 1) })} {top.pct > -0.05 ? w.top : fill(w.below, { p: f.pct(-top.pct), d: f.date(top.peak) })}
    </p>
  );
}

const W = 640;
const H = 240;
/** From this many times on, a plain scale would press the early years flat and hide their falls. */
const MANY_TIMES = 5;
/** Round values for the lines behind the chart: equal steps, or equal times on the other scale. */
function gridOf(lo: number, hi: number, log: boolean): number[] {
  if (log) {
    const times = hi / lo > 200 ? 10 : hi / lo > 20 ? 4 : 2;
    const out: number[] = [];
    for (let v = 10 ** Math.floor(Math.log10(lo)); v < hi; v *= times) if (v > lo) out.push(v);
    return out;
  }
  const raw = (hi - lo) / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v < hi; v += step) out.push(v);
  return out;
}

function Chart({ rows: every, falls: marks, f, w, name, pair, lang }: { lang: LangCode; rows: Row[]; falls: Fall[]; f: LongFormat; w: LongWords; name: string; pair?: { rows: Row[]; name: string } }) {
  // A pair shares its days, so both keep all of them; one line alone is thinned without losing its lowest and highest days.
  const rows = useMemo(() => (pair ? every : thin(every)), [every, pair]);
  const [at, setAt] = useState<number | null>(null);
  const i = Math.min(at ?? rows.length - 1, rows.length - 1);
  const vals = [...rows, ...(pair?.rows ?? [])].map(([, v]) => v);
  const [lo, hi] = [Math.min(...vals), Math.max(...vals)];
  const log = hi / lo > MANY_TIMES;
  const s = (v: number) => (log ? Math.log(v) : v);
  const y = (v: number) => 6 + ((s(hi) - s(v)) / (s(hi) - s(lo) || 1)) * (H - 12);
  const t = (d: string) => Date.parse(d);
  const [t0, t1] = [t(rows[0][0]), t(rows.at(-1)![0])];
  const x = (d: string) => ((Math.min(Math.max(t(d), t0), t1) - t0) / (t1 - t0 || 1)) * W;
  const path = (r: Row[]) => "M" + r.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(" L");
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const when = t0 + ((e.clientX - box.left) / box.width) * (t1 - t0);
    let best = 0;
    for (let k = 1; k < rows.length; k++) if (Math.abs(t(rows[k][0]) - when) < Math.abs(t(rows[best][0]) - when)) best = k;
    setAt(best);
  };
  const [d, v] = rows[i];
  const right = x(d) > W / 2;
  // In words: from every day we have, not from the thinned picture, or "the biggest move in one day" would be wrong. Texts are made when they are read.
  const { t: tr, ready } = usePrefs();
  const line = (r: Row[], name?: string): ChartSeries => ({
    name,
    log,
    percent: true,
    step: stepOf(r.map(([d]) => t(d) / 1000)),
    points: r.map(([d, value]) => ({ value, get when() { return f.date(d); }, get text() { return f.value(value); } })),
  });
  const told = pair ? [line(every, name), line(pair.rows, pair.name)] : [line(every)];
  const title = pair ? w.chart : `${name}. ${w.chart}`;
  return (
    <figure className="lg-chart">
      <figcaption>{w.chart}{log ? `. ${w.steps}` : ""}</figcaption>
      <div className="lg-plot" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={ready ? chartLabel(tr, lang, title, told) : title}>
          {marks.map((m) => (
            <rect key={m.peak} className="lg-fall" x={x(m.peak)} width={Math.max(1, x(m.low) - x(m.peak))} y={0} height={H} />
          ))}
          {gridOf(lo, hi, log).map((g) => (
            <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} />
          ))}
          {at != null && <line className="at" x1={x(d)} x2={x(d)} y1={0} y2={H} />}
          <path className="one" d={path(rows)} />
          {pair && <path className="two" d={path(pair.rows)} />}
        </svg>
        {gridOf(lo, hi, log).map((g) => (
          <span key={g} className="lg-y num" style={{ top: `${(y(g) / H) * 100}%` }} aria-hidden="true">
            {f.value(g)}
          </span>
        ))}
        {!pair && at != null && (
          <span className={`lg-tip num${right ? " left" : ""}`} style={{ left: `${(x(d) / W) * 100}%` }} aria-hidden="true">
            {f.date(d)}: <b>{f.value(v)}</b>
          </span>
        )}
      </div>
      <p className="lg-x day-src">
        <span>{f.date(rows[0][0])}</span>
        <span>{f.date(rows.at(-1)![0])}</span>
      </p>
      {pair && (
        <p className="lg-key">
          <span>{f.month(d)}</span>
          <span>
            <i /> {name} <b className="num">{f.value(v)}</b>
          </span>
          <span>
            <i className="two" /> {pair.name} <b className="num">{f.value(pair.rows[i][1])}</b>
          </span>
        </p>
      )}
      <ChartMore title={title} series={told} />
    </figure>
  );
}

/** More than these say nothing new; the list is sorted by size. */
const MOST_FALLS = 5;
function Falls({ list, f, w }: { list: Fall[]; f: LongFormat; w: LongWords }) {
  return (
    <section aria-labelledby="lg-falls">
      <h2 id="lg-falls">{w.fallsTitle}</h2>
      {list.length ? (
        <>
          <ul className="lg-falls">
            {list.slice(0, MOST_FALLS).map((x) => (
              <li key={x.peak}>
                <b className="num down">{f.signed(x.pct)}</b>
                <span>
                  {f.date(x.peak)} – {f.date(x.low)}
                  <small>
                    {w.down}: {f.span(x.peak, x.low)} · {w.back}: {x.back ? `${f.span(x.low, x.back)} (${f.month(x.back)})` : w.notBack}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <p className="day-src">{w.fallsNote}</p>
        </>
      ) : (
        <p>{w.noFalls}</p>
      )}
    </section>
  );
}

function Pair({ a, b, rows, other, start, money, lang, w }: { a: LongId; b: LongId; rows: Row[]; other: Row[]; start: string; money: Money; lang: LangCode; w: LongWords }) {
  const both = useMemo(() => together(rows, since(other, start)), [rows, other, start]);
  const f = longFormat(lang, "gold", "USD"); // months, no money
  const own = (id: LongId) => moneyName(LONG[id].dollars ? money : LONG[id].cash, lang);
  const col = (r: Row[]) => {
    const worst = falls(r, { least: 1 })[0];
    return { change: growth(r), worst };
  };
  const names = [w.name[a], w.name[b]];
  return (
    <section aria-labelledby="lg-pair">
      <h2 id="lg-pair">
        {names[0]} · {names[1]}
      </h2>
      {both ? (
        <>
          <Chart lang={lang} rows={both[0]} falls={[]} f={f} w={w} name={names[0]} pair={{ rows: both[1], name: names[1] }} />
          <table className="lg-table">
            <thead>
              <tr>
                <td />
                {names.map((n) => (
                  <th scope="col" key={n}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  [w.change, (c) => (c.change ? f.signed(c.change.pct) : "–")],
                  [w.worstFall, (c) => (c.worst ? f.signed(c.worst.pct) : "–")],
                  [w.fall, (c) => (c.worst ? `${f.month(c.worst.peak)} – ${f.month(c.worst.low)}` : "–")],
                  [w.back, (c) => (c.worst ? (c.worst.back ? f.span(c.worst.low, c.worst.back) : w.notBack) : "–")],
                ] as [string, (c: ReturnType<typeof col>) => string][]
              ).map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td className="num">{cell(col(both[0]))}</td>
                  <td className="num">{cell(col(both[1]))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="day-src">
            {w.both} {own(a) !== own(b) && fill(w.own, { a: names[0], b: names[1], m: own(a), n: own(b) })} {b === "dax" || a === "dax" ? w.what.dax : ""} <Source id={b} last={longFormat(lang, b, "USD").date(other.at(-1)![0])} w={w} />
          </p>
        </>
      ) : (
        <p>{w.noPair}</p>
      )}
    </section>
  );
}

const STAYS = [1, 5, 10, 20] as const;
/** Not one start but every one there is: how staying 1, 5, 10 or 20 years ended. */
function Stays({ rows, f, w }: { rows: Row[]; f: LongFormat; w: LongWords }) {
  const list = useMemo(() => STAYS.flatMap((y) => stay(rows, y) ?? []), [rows]);
  if (!list.length) return null;
  return (
    <section aria-labelledby="lg-stay">
      <h2 id="lg-stay">{w.stay}</h2>
      <ul className="lg-falls lg-stays">
        {list.map((s) => (
          <li key={s.years}>
            <b>{w.y[String(s.years) as Period]}</b>
            <span>
              {w.lower}: <b className="num">{f.pct((s.lower / s.n) * 100, 0)}</b> ({fill(w.starts, { k: f.value(s.lower), n: f.value(s.n) })})
              <small>
                {w.stayWorst}: {f.signed(s.worst, 0)} · {w.middle}: {f.signed(s.middle, 0)} · {w.best}: {f.signed(s.best, 0)}
              </small>
            </span>
          </li>
        ))}
      </ul>
      <p className="day-src">{fill(w.stayNote, { d: f.month(rows[0][0]) })}</p>
    </section>
  );
}

function Years({ rows, from, f, w }: { rows: Row[]; from: string; f: LongFormat; w: LongWords }) {
  const list = byYear(rows).filter((y) => y.year >= from.slice(0, 4)).reverse();
  if (!list.length) return null;
  const running = runningYear(rows, new Date().toISOString().slice(0, 10));
  return (
    <details className="day-fold lg-years">
      <summary>
        <span className="day-open">{w.years}</span>
      </summary>
      <table className="lg-table">
        <thead>
          <tr>
            <th scope="col">{w.year}</th>
            <th scope="col">{w.end}</th>
            <th scope="col">{w.change}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((y) => (
            <tr key={y.year}>
              <th scope="row">
                {y.year}
                {y.year === running && <small> ({w.soFar})</small>}
              </th>
              <td className="num">{f.value(y.value)}</td>
              <td className={`num ${moveTone(y.pct, 1)}`}>{f.signed(y.pct, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const MOST = 1e13;
function Monthly({ rows, from, start, onStart, cash, real, f, lang, w }: { rows: Row[]; from: string; start: string | null; onStart: (s: string) => void; cash: string; /** Amounts are in today's money. */ real: boolean; f: LongFormat; lang: LangCode; w: LongWords }) {
  const { locale } = langInfo(lang);
  const [text, setText] = useState(() => numFmt(locale, { maximumFractionDigits: 0 }).format(FIRST_AMOUNT[cash] ?? 100));
  const [own, setOwn] = useState("");
  const [first, last] = [rows[0][0].slice(0, 7), rows.at(-1)![0].slice(0, 7)];
  // The first month of a series may begin on its last days; the next one is whole.
  const at = start && start >= first && start <= last ? start : from < first ? first : from;
  const amount = readNumber(text);
  const good = amount > 0 && amount <= MOST;
  const p = good ? plan(rows, at, amount) : null;
  const later = `${Number(at.slice(0, 4)) + 1}${at.slice(4)}`;
  const p2 = good && later <= last ? plan(rows, later, amount) : null;
  const rate = own.trim() ? readNumber(own, false) : NaN;
  const rateOk = rate >= 0 && rate <= 30;
  const years = Array.from({ length: Number(last.slice(0, 4)) - Number(first.slice(0, 4)) + 1 }, (_, i) => String(Number(first.slice(0, 4)) + i));
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).filter((m) => `${at.slice(0, 4)}-${m}` >= first && `${at.slice(0, 4)}-${m}` <= last);
  const inYear = (y: string) => [`${y}${at.slice(4)}`, first, last].sort()[1]; // the same month, or the nearest one there is
  const monthName = (m: string) => dateFmt(locale, { month: "long", timeZone: "UTC" }).format(new Date(`2026-${m}-15T12:00:00Z`));
  return (
    <section aria-labelledby="lg-plan" className="lg-plan">
      <h2 id="lg-plan">{w.plan}</h2>
      <div className="calc-fields">
        <label>
          <span>
            {w.amount} ({moneyName(cash, lang)})
          </span>
          <input value={text} inputMode="decimal" autoComplete="off" aria-invalid={!good || undefined} onChange={(e) => setText(e.target.value)} />
          {!good && <small>1 – {f.value(MOST)}</small>}
        </label>
        <label>
          <span>
            {w.first}: {w.month}
          </span>
          <select value={at.slice(5)} onChange={(e) => onStart(`${at.slice(0, 5)}${e.target.value}`)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            {w.first}: {w.year}
          </span>
          <select value={at.slice(0, 4)} onChange={(e) => onStart(inYear(e.target.value))}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        {/* A savings rate is in the money of its day: beside sums in today's prices it would look better than it was. */}
        {!real && <label>
          <span>{w.rate}</span>
          <input value={own} inputMode="decimal" autoComplete="off" aria-invalid={(!!own.trim() && !rateOk) || undefined} onChange={(e) => setOwn(e.target.value)} />
          {own.trim() && !rateOk && <small>0 – 30</small>}
        </label>}
      </div>
      <div role="status" className="lg-result">
        {p ? (
          <>
            <p className="lg-big">{fill(w.result, { n: f.value(p.n), a: f.cash(p.paid), v: f.cash(p.value), d: f.date(p.last) })}</p>
            {p.n > 2 && (
              <>
                {p.worst.value < p.worst.paid * 0.9999 && <p>{fill(w.worst, { d: f.date(p.worst.date), a: f.cash(p.worst.paid), v: f.cash(p.worst.value) })}</p>}
                <p>{p.under ? fill(w.under, { k: f.value(p.under), n: f.value(p.n) }) : w.never}</p>
              </>
            )}
            {p2 && p2.n > 2 && <p>{fill(w.later, { a: f.cash(p2.paid), v: f.cash(p2.value) })}</p>}
            {rateOk && !real && <p>{fill(w.account, { r: f.pct(rate, 1), v: f.cash(savings(p.days, amount, rate, p.last)) })}</p>}
          </>
        ) : (
          good && <p>{w.noPlan}</p>
        )}
      </div>
      <p className="day-src">{real ? w.planReal : w.planNote}</p>
    </section>
  );
}
