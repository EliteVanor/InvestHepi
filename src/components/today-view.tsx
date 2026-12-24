"use client";

/**
 * V_42: "What comes next": the next 24 hours on one line, in the reader's clock. The line is made on the device from the exchanges' calendars and
 * the typed-in dates, so it is there at once and without a network; the numbers around it (`/api/today`, `/api/home`) come after.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { calTitle } from "@/components/calendar-labels";
import { slower } from "@/lib/saver";
import { HANOI } from "@/lib/dates";
import { HOME_IDS, isHomeId, type HomeId } from "@/lib/home-id";
import { homeClock, homeDate, homeLines, signed, tone, type HomeDay } from "@/lib/home-lines";
import { HOME_MARKETS, guessHome, localName, marketName } from "@/lib/home-markets";
import { langInfo, type LangCode } from "@/lib/languages";
import { addDays, closeUtc, localNow } from "@/lib/markets";
import { noAnswer, saveDay, savedDay } from "@/lib/offline";
import { fillIn as fill } from "@/lib/one-stop";
import { listsEnding, RELEASES } from "@/lib/releases";
import { stockPath } from "@/lib/stock/path";
import { symLabel } from "@/lib/symbols";
import type { TermId } from "@/lib/terms/ids";
import { dayLine, daysAfter, shutTime, type DividendDay, type Mark } from "@/lib/today/line";
import type { TodayData } from "@/lib/today/read";
import { todayPath } from "@/lib/today/path";
import { aboutOf, levelLines, TERM_OF, type AboutId } from "@/lib/today/view";
import type { TodayWords } from "@/lib/today/words";
import type { UsDay } from "@/lib/us-day-lines";
import { usLines } from "@/lib/us-day-lines";
import { vnEvents, vnFuturesExpiry } from "@/lib/vn-events";
import { clockIn, sameClock } from "@/lib/zones";
import { IconPlus } from "./Icons";
import { PrefsProvider, usePrefs } from "./prefs";
import { useMinute } from "./use-minute";

export interface TodayProps {
  lang: LangCode;
  market: HomeId | null;
  w: TodayWords;
  /** The company page's words for dividends. */
  dividend: { cash: string; shares: string; bonus: string };
  /** Glossary names, in the page's language. */
  terms: Record<string, string>;
  /** Company pages and calendar files are open to everyone here. */
  open: boolean;
  children?: ReactNode;
}

export function TodayPage(p: TodayProps) {
  return (
    <PrefsProvider lang={p.lang}>
      <Today {...p} />
    </PrefsProvider>
  );
}

type Got<D> = { d: D; saved?: true } | "failed" | null;
const AGAIN_MS = 5 * 60_000;
/** One answer, kept on the device for a day without a network, asked again while the page is looked at. */
function useAsk<D extends { at: string; missing: unknown[] }>(path: string | null, key: string): Got<D> {
  const { api } = usePrefs();
  const [got, setGot] = useState<{ path: string; v: Got<D> } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    const load = () =>
      api<D>(path).then(
        (d) => {
          if (!live) return;
          setGot({ path, v: { d } });
          void saveDay(key, d);
        },
        async (e) => {
          const d = noAnswer(e) ? await savedDay<D>(key) : null;
          if (live) setGot((had) => (had?.path === path && had.v && had.v !== "failed" ? had : { path, v: d ? { d, saved: true } : "failed" }));
        },
      );
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), slower(AGAIN_MS));
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api, path, key]);
  return got?.path === path ? got.v : null;
}
const dataOf = <D,>(g: Got<D>): D | null => (g && g !== "failed" ? g.d : null);

function Today({ lang, market, w, dividend, terms, open, children }: TodayProps) {
  const { ready, tz, home, t, zoneName } = usePrefs();
  const now = useMinute();
  const [picked, setPicked] = useState<HomeId | null>(market);
  const [all, setAll] = useState(false);
  const [big, setBig] = useState(false);
  // Without a network the page is the copy the device kept: the address knows which market the reader wants.
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("market");
    if (isHomeId(m)) setPicked(m);
  }, []);
  const id: HomeId = picked ?? (isHomeId(home) ? home : guessHome(lang, tz));
  const today = useAsk<TodayData>(ready ? "/api/today" : null, "today");
  const day = useAsk<HomeDay>(ready ? `/api/home?market=${id}` : null, `home-${id}`);
  const us = useAsk<UsDay & { at: string }>(ready ? "/api/day?market=us" : null, "us");
  const at = useMemo(() => new Date(now), [now]);
  if (!ready) return <div className="skeleton td-wait" />;

  const name = (x: HomeId) => marketName(x, lang);
  const names = (list: readonly HomeId[]) => list.map(name).join(", ");
  const got = dataOf(today);
  const main: HomeId[] = id === "us" ? ["us"] : [id, "us"];
  const hanoi = localNow(at, HANOI).date;
  const span = [addDays(hanoi, -1), addDays(hanoi, 2)] as const;
  const line = dayLine({ now: at, zone: tz, markets: all ? HOME_IDS : main, big, main, results: got?.results, dividends: got?.dividends, vn: [...vnEvents(...span), ...vnFuturesExpiry(...span)] });
  const later = daysAfter(at);
  const ending = listsEnding(addDays(at.toISOString().slice(0, 10), 21));
  const { locale } = langInfo(lang);
  const longDay = (d: Date | string, zone = "UTC") => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: zone }).format(typeof d === "string" ? new Date(`${d}T12:00:00Z`) : d);
  const shortDay = (d: Date, zone: string) => new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: zone }).format(d);
  const dayOf = (d: Date) => localNow(d, tz).date;
  /** "Mon 09:00", or "09:00" on the reader's own day. */
  const mine = (d: Date) => `${dayOf(d) === dayOf(at) ? "" : `${shortDay(d, tz)} `}${clockIn(d, tz)}`;
  /** The market's own clock beside it, with its weekday when that is another one. */
  const there = (d: Date, zone: string) => (sameClock(zone, tz, d) ? "" : fill(w.there, { t: `${localNow(d, zone).date === dayOf(d) ? "" : `${shortDay(d, zone)} `}${clockIn(d, zone)}` }));

  // Every kind of row is explained once, at its first place.
  const told = new Set<AboutId>();
  const usDay = dataOf(us);
  const lastResult = (m: Mark) => {
    const want = m.release === "cpi" ? "inflation" : m.release === "jobs" ? "jobless" : null;
    const l = want && usDay ? usLines(usDay, t, lang).find((x) => x.id === want) : null;
    return l ? [...l.text, ...(l.more ?? [])].join(" ") : "";
  };
  const about = (m: Mark) => {
    const what = aboutOf(m);
    const last = lastResult(m);
    const src = m.release ? RELEASES[m.release].src : null;
    const first = !!what && !told.has(what);
    if (what) told.add(what);
    const from = m.results ? "Finnhub" : m.dividends ? "VNDirect" : "";
    if (!first && !last && !src && !from) return null;
    const term: TermId | undefined = m.release === "fed" ? "federal-reserve" : what ? TERM_OF[what] : undefined;
    return (
      <>
        {first && <p>{w.about[what!]}</p>}
        {last && <p>{last}</p>}
        <p className="day-src">
          {first && term && <a href={`/learn/${term}?lang=${lang}`}>{fill(w.read, { t: terms[term] })}</a>}
          {first && term && (src || from) && " · "}
          {from}
          {src && (
            <a href={src} target="_blank" rel="noopener noreferrer">
              {RELEASES[m.release!].paper ? new URL(src).hostname.replace(/^www\./, "") : w.source}
            </a>
          )}
        </p>
      </>
    );
  };
  const firm = (x: { symbol: string; name: string }) => (open ? <a href={stockPath(x.symbol, lang)}>{x.name}</a> : x.name);
  const firms = (words: string, list: { symbol: string; name: string }[]) => {
    const [before, after] = words.split("{l}");
    return (
      <>
        {before}
        {list.map((x, i) => (
          <span key={x.symbol}>
            {i > 0 && ", "}
            {firm(x)}
          </span>
        ))}
        {after}
      </>
    );
  };
  const paid = (d: DividendDay) =>
    d.kind === "cash" ? fill(dividend.cash, { v: new Intl.NumberFormat(locale, { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(d.amount) }) : fill(dividend[d.kind], { n: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(d.amount) });
  const title = (m: Mark): ReactNode => {
    if (m.kind === "open") return fill(m.off ? w.opensLate : w.opens, { l: names(m.markets) });
    if (m.kind === "close") return fill(m.off ? w.closesEarly : w.closes, { l: names(m.markets) });
    if (m.results) return firms(!m.at ? w.onDay : m.results[0].hour === "bmo" ? w.before : w.afterwards, m.results);
    if (m.dividends) return w.dividend;
    return calTitle(t, { date: m.date, title: m.title!, kind: "macro", importance: m.importance });
  };
  const ics = (m: Mark) =>
    open && m.title ? (
      <a className="icon-btn cal-add" href={`/api/today/ics?${new URLSearchParams({ date: m.date, title: m.title, lang })}`} aria-label={`${t("cal.add")}: ${calTitle(t, { date: m.date, title: m.title, kind: "macro", importance: m.importance })}`} title={t("cal.add")}>
        <IconPlus />
      </a>
    ) : null;
  const inside = (m: Mark) => (
    <div className="td-what">
      <div className="td-name">
        <strong className={m.importance === 3 ? "" : "td-minor"}>{title(m)}</strong>
        {ics(m)}
      </div>
      {m.dividends && (
        <ul className="td-list">
          {m.dividends.map((d) => (
            <li key={d.symbol + d.kind}>
              {firm(d)}. {paid(d)}
            </li>
          ))}
        </ul>
      )}
      {m.moved != null && Math.abs(m.moved) === 60 && <p>{m.moved < 0 ? w.hourEarlier : w.hourLater}</p>}
      {m.expected && <p>{w.expected}</p>}
      {about(m)}
    </div>
  );
  const row = (m: Mark, past = false) => {
    const local = m.at ? there(m.at, m.tz) : "";
    return (
      <li key={m.key} className={past ? "td-past" : undefined}>
        <div className="td-when">
          <time dateTime={m.at!.toISOString()}>{clockIn(m.at!, tz)}</time>
          {local && <small>{local}</small>}
        </div>
        {inside(m)}
      </li>
    );
  };
  /** Rows, with the reader's day named where it changes. */
  const rows = (list: Mark[], past = false) =>
    list.flatMap((m, i) => {
      const before = i ? list[i - 1].at! : past ? null : at;
      const turn = before ? dayOf(before) !== dayOf(m.at!) : dayOf(m.at!) !== dayOf(at);
      return [...(turn ? [<li key={`day ${m.key}`} className="td-day">{longDay(m.at!, tz)}</li>] : []), row(m, past)];
    });
  const backToday = line.past.length > 0 && dayOf(line.past.at(-1)!.at!) !== dayOf(at);

  const missing = got?.missing.length ? fill(w.missing, { l: got.missing.map((x) => w.parts[x]).join(", ") }) : "";
  const kept = [today, day].find((g) => g && g !== "failed" && g.saved);
  const change = (m: HomeId) => {
    setPicked(m);
    window.history.replaceState(null, "", todayPath({ market: m, lang }));
  };
  return (
    <>
      <div className="td-pick sp-screen">
        <label>
          <span>{w.market}</span>
          <select value={id} onChange={(e) => isHomeId(e.target.value) && change(e.target.value)}>
            {HOME_IDS.map((x) => (
              <option key={x} value={x}>
                {name(x)}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>{w.show}</legend>
          <button type="button" className={`pill-btn${all ? "" : " active"}`} aria-pressed={!all} onClick={() => setAll(false)}>
            {id === "us" ? name("us") : fill(w.mine, { m: name(id) })}
          </button>
          <button type="button" className={`pill-btn${all ? " active" : ""}`} aria-pressed={all} onClick={() => setAll(true)}>
            {w.all}
          </button>
        </fieldset>
        <label className="lg-check">
          <input type="checkbox" checked={big} onChange={(e) => setBig(e.target.checked)} /> <span>{w.big}</span>
        </label>
      </div>
      <ol className="td-line">
        {rows(line.past, true)}
        {backToday && <li className="td-day">{longDay(at, tz)}</li>}
        <li className="td-now" aria-current="time">
          <div className="td-when">
            <time dateTime={at.toISOString()}>{clockIn(at, tz)}</time>
            <small>{zoneName(tz)}</small>
          </div>
          <div className="td-what">
            <strong>{w.now}</strong>
            <p>{line.open.length ? fill(w.open, { l: names(line.open) }) : w.none}</p>
          </div>
        </li>
        {rows(line.next)}
      </ol>
      {!line.next.length && <p>{w.nothing}</p>}
      {line.anytime.length > 0 && (
        <section aria-labelledby="td-any">
          <h2 id="td-any">{w.anytime}</h2>
          <ul className="td-rest">
            {line.anytime.map((m) => (
              <li key={m.key}>
                <span className="td-date">{sameClock(m.tz, tz, at) ? longDay(m.date) : fill(w.dayThere, { d: longDay(m.date) })}</span>
                {inside(m)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {line.shut.length > 0 && (
        <section aria-labelledby="td-shut">
          <h2 id="td-shut">{w.shut}</h2>
          <ul className="td-list">
            {line.shut.map((s) => (
              <li key={s.market}>
                {fill(w.again, { m: name(s.market), t: `${homeDate(dayOf(s.opens), lang)}, ${clockIn(s.opens, tz)}` })}
                {s.expected && ` (${w.expected})`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {later.length > 0 && (
        <section aria-labelledby="td-after">
          <h2 id="td-after">{w.after}</h2>
          <ul className="td-rest">
            {later.map((m) => (
              <li key={m.key}>
                <span className="td-date">
                  {m.at ? `${longDay(m.at, tz)}, ${clockIn(m.at, tz)}` : fill(w.dayThere, { d: longDay(m.date) })}
                </span>
                {inside(m)}
              </li>
            ))}
          </ul>
          {ending.length > 0 && <p className="day-src">{fill(w.ends, { l: ending.map((x) => calTitle(t, { date: "", title: RELEASES[x].title, kind: "macro", importance: 2 })).join(", ") })}</p>}
        </section>
      )}
      {kept && kept !== "failed" && <p className="sp-note">{fill(w.saved, { t: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(kept.d.at)) })}</p>}
      {(today === "failed" || day === "failed") && <p className="sp-note" role="status">{w.failed}</p>}
      <Session id={id} at={at} tz={tz} day={dataOf(day)} got={got} w={w} lang={lang} mine={mine} wait={!day || !today} />
      {got && (
        <section aria-labelledby="td-levels">
          <h2 id="td-levels">
            {w.levels}: {localName(HOME_MARKETS[id].index, symLabel(HOME_MARKETS[id].index), lang)}
          </h2>
          {got.levels[id] ? (
            <>
              {levelLines(got.levels[id]!, w, lang).map((s) => (
                <p key={s}>{s}</p>
              ))}
              <p className="day-src">
                {w.facts} <a href={`/learn/moving-average?lang=${lang}`}>{fill(w.read, { t: terms["moving-average"] })}</a>
              </p>
            </>
          ) : (
            <p>{w.noLevels}</p>
          )}
        </section>
      )}
      {missing && <p className="day-src">{missing}</p>}
      {children}
    </>
  );
}

/** The chosen market's session, and what happened elsewhere while it was shut. */
function Session({ id, at, tz, day, got, w, lang, mine, wait }: { id: HomeId; at: Date; tz: string; day: HomeDay | null; got: TodayData | null; w: TodayWords; lang: LangCode; mine: (d: Date) => string; wait: boolean }) {
  const { t } = usePrefs();
  const s = shutTime(id, at);
  const end = s.to ?? at;
  const lines = day ? homeLines(day, t, lang, at.getTime()) : [];
  const moves = HOME_IDS.flatMap((x) => {
    const i = got?.indexes[x];
    if (!i || x === id) return [];
    const zone = HOME_MARKETS[x].tz;
    const closed = closeUtc(i.session, zone);
    // Its day ended while ours was shut, or it trades while ours is shut.
    if (i.live ? s.to != null : closed <= s.from || closed > end) return [];
    return [{ x, i, when: i.live ? w.still : fill(w.closedAt, { t: mine(closed) }) }];
  });
  const news = (day?.news ?? []).filter((n) => new Date(n.at) > s.from && new Date(n.at) <= end);
  if (wait && !day && !got) return <><p className="muted" role="status">{w.loading}</p><div className="skeleton td-late" /></>;
  return (
    <>
      {day && (
        <section aria-labelledby="td-last">
          <h2 id="td-last">
            {day.index?.live && homeClock(id, at).state !== "closed" ? w.soFar : w.last}: {marketName(id, lang)}
          </h2>
          {lines.map((l) => (
            <div key={l.id} className="td-said">
              <p>{l.text.join(" ")}</p>
              <p className="day-src">
                {l.day} · {l.source}
              </p>
            </div>
          ))}
          {!lines.length && <p>{t("vd.failed")}</p>}
        </section>
      )}
      <section aria-labelledby="td-since">
        <h2 id="td-since">{s.to ? w.night : w.since}</h2>
        {got && (moves.length ? (
          <ul className="td-moves">
            {moves.map(({ x, i, when }) => (
              <li key={x}>
                <span>
                  {localName(HOME_MARKETS[x].index, symLabel(HOME_MARKETS[x].index), lang)} <small>{marketName(x, lang)}, {when}</small>
                </span>
                <span className={`num ${tone(i.changePct)}`}>{signed(i.changePct, lang)}</span>
              </li>
            ))}
          </ul>
        ) : (
          !got.missing.includes("indexes") && <p>{w.noMoves}</p>
        ))}
        {got && moves.length > 0 && <p className="day-src">{[...new Set(moves.map(({ i }) => i.source))].join(", ")}</p>}
        {day && !day.missing.includes("news") && (
          <>
            <h3>{w.news}</h3>
            {news.length ? (
              <ul className="td-news">
                {news.map((n) => (
                  <li key={n.link}>
                    <a href={n.link} target="_blank" rel="noopener noreferrer" lang={n.lang}>
                      {n.title}
                    </a>
                    <small>
                      {n.source} · {mine(new Date(n.at))}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{w.noNews}</p>
            )}
          </>
        )}
      </section>
    </>
  );
}
