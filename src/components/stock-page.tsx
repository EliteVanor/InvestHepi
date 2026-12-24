"use client";

/**
 * V_39: the parts of a company's page that need the browser: the chart, the numbers (`/api/stock`, asked here and not by the server,
 * so that a crawler starts no price request) and what depends on them. The server passes the words and what it holds itself.
 */
import { Suspense, use, useEffect, useState, type ReactNode } from "react";
import { slower } from "@/lib/saver";
import { dayIn } from "@/lib/dates";
import { langInfo, type LangCode } from "@/lib/languages";
import { exchangeTz, symLabel } from "@/lib/symbols";
import { speaksOfMove } from "@/lib/stock/headline";
import { roomUsed, verdict, type Leg, type StockDate, type StockDay } from "@/lib/stock/lines";
import type { StockWords } from "@/lib/stock/words";
import type { CallEnd, NamedCard, NamedNews, StockCalls, StockNews } from "@/lib/stock/page";
import { signed } from "@/lib/home-lines";
import { likeLine } from "@/lib/long/like-line";
import { longOf, longPath } from "@/lib/long/series";
import { storyPath } from "@/lib/stories/link";
import { dayWords, sectorName, SECTOR_INDEXES, type SectorId } from "@/lib/vn-day-lines";
import type { T } from "@/lib/i18n/core";
import { LiveChart } from "./LiveChart";
import { PrefsProvider, usePrefs } from "./prefs";
import { SmallChart } from "./small-chart";
import { LocalTime } from "./story-page";
import { ThreadSteps, type ThreadWords } from "./thread-steps";
import { fillIn as fill } from "@/lib/one-stop";

/** What the server tells the browser about the company. */
export interface StockWho {
  symbol: string;
  name: string;
  company: boolean;
  vn: boolean;
  us: boolean;
  /** Its line of business, in the page's language. */
  business?: string;
}
interface Props {
  who: StockWho;
  lang: LangCode;
  w: StockWords;
  news: Promise<StockNews>;
  calls: StockCalls;
  long: ThreadWords & { overDays: string; dots: string; noDays: string };
  children?: ReactNode;
}

const AGAIN_MS = 60_000;
/** A sentence that may already end in a short date's full stop ("22. Dez."). */
const end = (s: string, lang: LangCode) => (s.endsWith(".") ? s : lang === "ja" || lang === "zh" ? `${s}。` : `${s}.`);
const plainDay = (d: string, lang: LangCode, year = false) => new Intl.DateTimeFormat(langInfo(lang).locale, { ...(year ? {} : { weekday: "short" as const }), day: "numeric", month: "short", ...(year ? { year: "numeric" as const } : {}), timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
const pctOf = (x: number, lang: LangCode) => new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", maximumFractionDigits: 0 }).format(x);
const tone = (n: number) => (Math.abs(n) < 0.005 ? "flat" : n > 0 ? "up" : "down");
const legName = (t: T, l: Leg) => ((SECTOR_INDEXES as readonly string[]).includes(l.symbol) ? sectorName(t, l.symbol as SectorId) : symLabel(l.symbol));

export function StockPage(p: Props) {
  return (
    <PrefsProvider lang={p.lang}>
      <Numbers {...p} />
    </PrefsProvider>
  );
}

/** The numbers, read again every minute while the page is looked at. */
function useDay(symbol: string): StockDay | "failed" | null {
  const { api } = usePrefs();
  const [day, setDay] = useState<StockDay | "failed" | null>(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      api<StockDay>(`/api/stock?symbol=${encodeURIComponent(symbol)}`).then(
        (d) => live && setDay(d),
        () => live && setDay((had) => (had && had !== "failed" ? had : "failed")),
      );
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), slower(AGAIN_MS));
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api, symbol]);
  return day;
}

function Numbers({ who, lang, w, news, calls, long, children }: Props) {
  const { t, ready } = usePrefs();
  const got = useDay(who.symbol);
  // The words of numbers and dates are in the reader's language file: nothing is shown in English before it is here.
  const day = ready && got && got !== "failed" ? got : null;
  const f = dayWords(t, lang);
  const v = day?.price ? verdict(day.price.pct, day.beside) : null;
  const today = dayIn(exchangeTz(who.symbol));
  const waiting = !ready || got === null;
  const [dots, setDots] = useState<string[]>();
  useEffect(() => {
    let live = true;
    void Promise.resolve(news).then((n) => live && n.long.length && setDots(n.long.flatMap((x) => x.steps.map((s) => s.at))), () => {});
    return () => void (live = false);
  }, [news]);
  return (
    <>
      <div className="card st-chart">{ready ? <LiveChart symbol={who.symbol} height={240} calls={markers(calls)} stories={dots} /> : <div className="skeleton st-wait" />}</div>
      {got === "failed" && <p className="sp-note">{w.noPrice}</p>}
      {waiting && (
        <p className="muted st-late" role="status">
          {w.loading}
        </p>
      )}
      {day?.price && day.like && (
        <p>
          <b className={`num ${tone(day.price.pct)}`}>{signed(day.price.pct, lang)}</b> ({plainDay(day.price.session, lang)}). {likeLine(day.like, day.price.pct, t)}{" "}
          {longOf(who.symbol) && <a href={longPath({ i: longOf(who.symbol)!, lang })}>{t("long.title")} ›</a>}
        </p>
      )}
      {day?.price && day.beside && (
        <section aria-labelledby="st-beside">
          <h2 id="st-beside">{w.beside}</h2>
          <ul className="st-legs">
            <LegRow name={who.name} pct={day.price.pct} own lang={lang} />
            {day.beside.group && <LegRow name={who.business ? fill(who.vn ? w.groupVn : w.groupUs, { b: who.business, f: day.beside.group.via ?? day.beside.group.symbol }) : legName(t, day.beside.group)} pct={day.beside.group.pct} lang={lang} />}
            {day.beside.market && <LegRow name={legName(t, day.beside.market)} note={day.beside.market.via ? t("strip.viaShort", { etf: day.beside.market.via }) : undefined} pct={day.beside.market.pct} lang={lang} />}
          </ul>
          <p>{v === "alone" && !day.beside.group ? w.aloneMarket : v ? w.verdict[v] : null}</p>
          <p className="day-src">{end(fill(w.sameDay, { d: plainDay(day.price.session, lang) }), lang)} {fill(w.source, { s: [...new Set([day.price.source, ...(day.beside.group && who.vn ? ["VNDirect"] : [])])].join(", ") })}</p>
        </section>
      )}
      <Suspense fallback={<section><h2>{w.why}</h2><p className="muted">{w.loading}</p></section>}>
        <Why news={news} day={day} settled={got !== null} still={v === "still"} lang={lang} w={w} />
      </Suspense>
      <Suspense fallback={null}>
        <Long news={news} lang={lang} w={long} />
      </Suspense>
      {day?.flow && (
        <section aria-labelledby="st-foreign">
          <h2 id="st-foreign">{w.foreign}</h2>
          <p>{flowLine(day.flow, w, f)}</p>
          {day.room && <p>{fill(day.room.left / day.room.max < 0.001 ? w.roomFull : w.room, { n: f.short(day.room.left), p: roomText(roomUsed(day.room), lang) })}</p>}
          <SmallChart chart={{ kind: "bars", title: w.chart, rows: [...day.flow.days].sort((a, b) => a.date.localeCompare(b.date)).map((d) => ({ date: d.date, day: f.day(d.date), value: d.net, text: d.net == null ? "–" : `${d.net < 0 ? "−" : "+"}${f.dong(d.net)}` })) }} />
          <p className="day-src">{fill(w.source, { s: "VNDirect" })}</p>
        </section>
      )}
      {day && <Dates day={day} today={today} lang={lang} w={w} t={t} />}
      {day?.ratios && <Ratios r={day.ratios} lang={lang} w={w} t={t} />}
      <Calls calls={calls} lang={lang} w={w} t={ready ? t : null} />
      {!!day?.notices?.length && (
        <section aria-labelledby="st-notices">
          <h2 id="st-notices">{w.notices}{w.noticesLang && <small> ({w.noticesLang})</small>}</h2>
          <ul className="st-list">
            {day.notices.map((n) => (
              <li key={n.url} lang="vi">
                <a href={n.url} target="_blank" rel="noreferrer">{n.title}</a>
                <small lang={lang}>{plainDay(n.date, lang, true)}</small>
              </li>
            ))}
          </ul>
          <p className="day-src">{fill(w.source, { s: "VNDirect" })}</p>
        </section>
      )}
      {!!day?.filings?.length && (
        <section aria-labelledby="st-filings">
          <h2 id="st-filings">{w.filings}</h2>
          <ul className="st-list">
            {day.filings.map((x) => (
              <li key={x.url}>
                <a href={x.url} target="_blank" rel="noreferrer">{x.form}</a> <span>{w.form[x.form]}{x.items.length ? `: ${x.items.map((i) => w.item[i]).join(", ")}` : ""}</span>
                <small>{plainDay(x.date, lang, true)}</small>
              </li>
            ))}
          </ul>
          <p className="day-src">{fill(w.source, { s: "SEC EDGAR" })}</p>
        </section>
      )}
      <Suspense fallback={null}>
        <Older news={news} day={day} lang={lang} w={w} />
      </Suspense>
      {day && (day.missing.length > 0 || day.none.length > 0) && (
        <div className="sp-note st-missing">
          {day.missing.length > 0 && <p>{fill(w.missing, { l: f.list(day.missing.map((m) => w.part[m])) })}</p>}
          {day.none.map((n) => (
            <p key={n}>{{ earnings: w.noEarnings, dividends: w.noDividends, ratios: w.noRatios }[n]}</p>
          ))}
        </div>
      )}
      {children}
    </>
  );
}

const markers = (c: StockCalls) => c.list.filter((x) => !x.week).map((x) => ({ date: x.date, direction: x.direction, correct: x.end === "right" ? true : x.end === "wrong" ? false : undefined }));

function LegRow({ name, note, pct, own, lang }: { name: string; note?: string; pct: number; own?: boolean; lang: LangCode }) {
  return (
    <li className={own ? "own" : undefined}>
      <span>
        {name}
        {note && <small> {note}</small>}
      </span>
      <b className={`chip num ${tone(pct)}`}>{movePct(pct, lang)}</b>
    </li>
  );
}
const movePct = (n: number, lang: LangCode) => new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" }).format(n / 100).replace(/^-/, "−");

type Fmt = ReturnType<typeof dayWords>;
/** Under a hundredth of what changed hands, "bought more" says nothing. */
function flowLine(flow: NonNullable<StockDay["flow"]>, w: StockWords, f: Fmt): string {
  const known = flow.days.filter((d) => d.net != null);
  const gaps = flow.days.length - known.length;
  const size = known.reduce((s, d) => s + Math.abs(d.net!), 0);
  const line = Math.abs(flow.net) < size * 0.05 ? w.even : flow.net > 0 ? w.bought : w.sold;
  return `${fill(line, { n: flow.days.length, v: f.dong(flow.net) })}${gaps ? ` ${gaps === 1 ? w.gap1 : fill(w.gaps, { n: gaps })}` : ""}`;
}
/** "100%" only when it is: 99.6% of the limit still leaves room. */
const roomText = (p: number, lang: LangCode) => new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", maximumFractionDigits: p > 99 && p < 100 ? 1 : 0, roundingMode: "floor" } as Intl.NumberFormatOptions).format(p / 100);

/* ------------------------------------------------------------- news */

const merge = (a: NamedNews[], b: NamedNews[]) => {
  const seen = new Set<string>();
  const key = (n: NamedNews) => n.title.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
  return [...a, ...b].filter((n) => !seen.has(key(n)) && !seen.has(n.link) && (seen.add(key(n)), seen.add(n.link), true)).sort((x, y) => y.at.localeCompare(x.at));
};
const reports = (day: StockDay | null): NamedNews[] => (day?.reports ?? []).map((r) => ({ ...r, also: [], lang: "en" }));

function Why({ news, day, settled, still, lang, w }: { news: Promise<StockNews>; day: StockDay | null; settled: boolean; still: boolean; lang: LangCode; w: StockWords }) {
  const n = use(news);
  // Reports about the price first, then the others, each newest first.
  const all = merge(n.why, reports(day).filter((r) => r.at >= n.since));
  const list = [...all.filter((r) => speaksOfMove(r.title)), ...all.filter((r) => !speaksOfMove(r.title))];
  const read = n.read + (day?.reports?.length ?? 0);
  return (
    <section aria-labelledby="st-why">
      <h2 id="st-why">{w.why}</h2>
      {n.cards.map((c) => (
        <CardLink key={c.section + c.id} c={c} lang={lang} />
      ))}
      {list.length > 0 && (
        <>
          <p className="day-src">{fill(w.whySince, { d: plainDay(n.sinceDay, lang) })}</p>
          <NewsList list={list} lang={lang} first={5} />
        </>
      )}
      {list.length + n.cards.length > 0 ? (
        <p>{w.whyCare}</p>
      ) : read === 0 ? (
        <p>{w.newsDown}</p>
      ) : (
        // The company's own reports come with the numbers: nothing is ruled out before they are here.
        settled && (
          <p>
            {still ? w.verdict.still : w.whyNone} <span className="muted">{fill(w.whyRead, { n: read })}</span>
          </p>
        )
      )}
    </section>
  );
}

function Older({ news, day, lang, w }: { news: Promise<StockNews>; day: StockDay | null; lang: LangCode; w: StockWords }) {
  const n = use(news);
  const list = merge(n.older, reports(day).filter((r) => r.at < n.since));
  if (n.read === 0 && !list.length) return null;
  return (
    <section aria-labelledby="st-news">
      <h2 id="st-news">{w.news}</h2>
      {list.length ? <NewsList list={list} lang={lang} first={5} /> : <p className="muted">{w.newsNone}</p>}
    </section>
  );
}

/** V_47: the news of a company as stories, not as a list of headlines. */
function Long({ news, lang, w }: { news: Promise<StockNews>; lang: LangCode; w: Props["long"] }) {
  const n = use(news);
  if (!n.long.length && !n.noDays) return null;
  return (
    <section aria-labelledby="st-long">
      <h2 id="st-long">{w.overDays}</h2>
      <p className="muted">{n.long.length ? w.dots : w.noDays}</p>
      {n.long.map((t) => (
        <ThreadSteps key={t.id} steps={t.steps} lang={lang} words={w} />
      ))}
    </section>
  );
}

const CardLink = ({ c, lang }: { c: NamedCard; lang: LangCode }) => (
  <a className="st-card" href={storyPath(c.section, c.id, lang)} lang={c.lang}>
    {c.title}
    <small lang={lang}>
      InvestHepi · <LocalTime at={c.at} lang={lang} />
    </small>
  </a>
);

function NewsList({ list, lang, first }: { list: NamedNews[]; lang: LangCode; first: number }) {
  const item = (n: NamedNews) => (
    <li key={n.link}>
      <a href={n.link} target="_blank" rel="noreferrer" lang={n.lang}>
        {n.title}
      </a>
      <small>
        {[n.source, ...n.also].join(", ")} · <LocalTime at={n.at} lang={lang} />
      </small>
    </li>
  );
  return (
    <>
      <ul className="st-list">{list.slice(0, first).map(item)}</ul>
      {list.length > first && (
        <details className="day-fold">
          <summary>
            <span className="day-open">+ {list.length - first}</span>
          </summary>
          <ul className="st-list">{list.slice(first).map(item)}</ul>
        </details>
      )}
    </>
  );
}

/* ------------------------------------------------------------- dates, size, calls */

function Dates({ day, today, lang, w, t }: { day: StockDay; today: string; lang: LangCode; w: StockWords; t: T }) {
  if (!day.dates.length) return null;
  const f = dayWords(t, lang);
  const ahead = (d: StockDate) => d.date >= today || (!!d.to && d.to >= today);
  const rows = [...day.dates.filter(ahead).sort((a, b) => a.date.localeCompare(b.date)), ...day.dates.filter((d) => !ahead(d))];
  const n = (x?: number) => new Intl.NumberFormat(langInfo(lang).locale, { maximumFractionDigits: 2 }).format(x ?? 0);
  const text = (d: StockDate): [string, string] => {
    const buy = d.date > today;
    const paid = d.kind === "cash" && d.to ? fill(w.paid, { d: plainDay(d.to, lang, true) }) : "";
    if (d.kind === "earnings") return [w.earnings, d.at === "bmo" ? w.bmo : d.at === "amc" ? w.amc : ""];
    if (d.kind === "cash") return [fill(w.cash, { v: f.rate(d.amount ?? 0) }), [buy ? w.cashDay : "", paid].filter(Boolean).join(" ")];
    if (d.kind === "shares" || d.kind === "bonus") return [fill(w[d.kind], { n: n(d.amount) }), buy ? w.sharesDay : ""];
    if (d.kind === "meeting") return [w.meeting, ""];
    return d.kind === "early" ? [fill(w.early, { t: d.at ?? "" }), ""] : [w.closed, ""];
  };
  return (
    <section aria-labelledby="st-dates">
      <h2 id="st-dates">{w.dates}</h2>
      <ul className="st-dates">
        {rows.map((d) => {
          const [what, more] = text(d);
          return (
            <li key={d.kind + d.date} className={ahead(d) ? undefined : "past"}>
              <time dateTime={d.date}>
                {plainDay(d.date, lang, !ahead(d))}
                {d.kind === "closed" && d.to ? ` – ${plainDay(d.to, lang)}` : ""}
                {!ahead(d) && <small> ({w.past})</small>}
              </time>
              <span>
                <b>{what}</b>
                {more && <small>{more}</small>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Ratios({ r, lang, w, t }: { r: NonNullable<StockDay["ratios"]>; lang: LangCode; w: StockWords; t: T }) {
  const f = dayWords(t, lang);
  const x = (n: number) => new Intl.NumberFormat(langInfo(lang).locale, { maximumFractionDigits: 1 }).format(n);
  const rows: [string, string, string][] = [];
  if (r.cap != null) rows.push([w.cap, f.dong(r.cap), w.capIs]);
  if (r.pe != null) rows.push([w.pe, x(r.pe), fill(w.peIs, { n: x(r.pe) })]);
  else if (r.eps != null && r.eps < 0) rows.push([w.pe, "–", w.loss]);
  if (r.pb != null) rows.push([w.pb, x(r.pb), fill(w.pbIs, { n: x(r.pb) })]);
  if (r.eps != null) rows.push([w.eps, `${r.eps < 0 ? "−" : ""}${f.rate(Math.abs(r.eps))}`, ""]);
  return (
    <section aria-labelledby="st-ratios">
      <h2 id="st-ratios">{w.ratios}</h2>
      <dl className="st-facts">
        {rows.map(([k, v, is]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>
              <b className="num">{v}</b>
              {is && <small>{is}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <p>{w.ratioNote}</p>
      <p className="day-src">
        {end(plainDay(r.date, lang, true), lang)} {fill(w.source, { s: "VNDirect" })}
      </p>
    </section>
  );
}

const FIRST_CALLS = 5;
const LEAST_DAYS = 5;
function Calls({ calls, lang, w, t }: { calls: StockCalls; lang: LangCode; w: StockWords; t: T | null }) {
  const r = calls.rate;
  const end: Record<CallEnd, string> = { right: w.right, wrong: w.wrong, small: w.small, open: w.open, uncounted: w.uncounted, closed: w.closed };
  const row = (c: StockCalls["list"][number], i: number) => (
    <li key={c.date + i}>
      <span>
        {plainDay(c.date, lang)} · {c.week ? w.week : w.day}
      </span>
      <span>
        {t?.(`dir.${c.direction}`)} → <b className={`st-${c.end}`}>{end[c.end]}</b>
        {c.pct != null && <small className="num"> {movePct(c.pct, lang)}</small>}
      </span>
    </li>
  );
  return (
    <section aria-labelledby="st-calls">
      <h2 id="st-calls">{w.calls}</h2>
      {calls.down ? (
        <p>{fill(w.missing, { l: w.calls })}</p>
      ) : !calls.list.length ? (
        <p>{w.callsNone}</p>
      ) : (
        <>
          {/* A share of one or two days says nothing: the list below does. */}
          {r && r.n >= LEAST_DAYS && (
            <p>
              {fill(w.callsRate, { p: pctOf(r.rate, lang), n: r.n, a: pctOf(r.low, lang), b: pctOf(r.high, lang), u: pctOf(r.base, lang) })} {r.n < 30 ? w.callsFew : ""}
            </p>
          )}
          <ul className="st-calls">{calls.list.slice(0, FIRST_CALLS).map(row)}</ul>
          {calls.list.length > FIRST_CALLS && (
            <details className="day-fold">
              <summary>
                <span className="day-open">+ {calls.list.length - FIRST_CALLS}</span>
              </summary>
              <ul className="st-calls">{calls.list.slice(FIRST_CALLS).map(row)}</ul>
            </details>
          )}
          <p className="day-src">{w.callsNote}</p>
        </>
      )}
    </section>
  );
}
