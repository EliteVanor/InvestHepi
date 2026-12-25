"use client";

/** V_38: the reader's own market, first on World: its index, currency, large companies and headlines. The market is a guess until they pick one. */
import { useEffect, useState, type ReactNode } from "react";
import { slower } from "@/lib/saver";
import { HOME_IDS, isHomeId, type HomeChoice, type HomeId } from "@/lib/home-id";
import { homeClock, homeDate, homeLines, homeMissing, sayWith, signed, tone, type HomeDay } from "@/lib/home-lines";
import { HOME_MARKETS, TAB_OF, guessHome, localName, marketName } from "@/lib/home-markets";
import { relTime } from "@/lib/i18n/core";
import { langInfo } from "@/lib/languages";
import { localNow } from "@/lib/markets";
import { noAnswer, saveDay, savedDay } from "@/lib/offline";
import type { DayWords } from "@/lib/play-queue";
import { storyDomId } from "@/lib/stories/view";
import { todayPath } from "@/lib/today/path";
import type { SectionId } from "@/lib/types";
import { useAccount } from "./account";
import { IconArrow, IconFlag } from "./Icons";
import { usePrefs } from "./prefs";
import { StockLink } from "./stock-link";
import { Closures } from "./sections/closures";
import { TermLink, useTermSheet } from "./terms";
import { useMinute } from "./use-minute";

const AGAIN_MS = 5 * 60_000;
/** Headlines before "More headlines"; Full shows them all. */
const FIRST_NEWS = 3;

/** The choice, saved on this device and in the account. */
export function useHome() {
  const { home, setHome, lang, tz, api } = usePrefs();
  const acc = useAccount();
  return {
    home,
    guess: guessHome(lang, tz),
    pick: (h: HomeChoice) => {
      setHome(h);
      if (acc.mode !== "multi" || acc.user) api("/api/settings", { method: "PUT", body: JSON.stringify({ home: h }) }).catch(() => {});
    },
  };
}

/** The phone's own list: one tap opens it, one tap picks. */
export function HomeSelect({ value, onPick, labelledBy, auto }: { value: string; onPick: (h: HomeChoice) => void; labelledBy: string; auto?: string }) {
  const { t, lang } = usePrefs();
  return (
    <select value={value} onChange={(e) => onPick(e.target.value as HomeChoice)} aria-labelledby={labelledBy}>
      {/* Shown until something is picked; it cannot be picked again. */}
      {auto && (
        <option value="auto" disabled>
          {auto}
        </option>
      )}
      {HOME_IDS.map((id) => (
        <option key={id} value={id}>
          {marketName(id, lang)}
        </option>
      ))}
      <option value="none">{t("home.none")}</option>
    </select>
  );
}

export function HomeBlock({ short, onLines, onTab, onTicker }: { short?: boolean; onLines?: (d: DayWords | null) => void; onTab: (s: SectionId) => void; onTicker: (symbol: string) => void }) {
  const { t, lang, api, reading } = usePrefs();
  const { home, guess, pick } = useHome();
  const id: HomeId = isHomeId(home) ? home : guess;
  const [day, setDay] = useState<HomeDay | "failed" | null>(null);
  const now = useMinute();
  useEffect(() => {
    let live = true;
    setDay(null);
    const load = () =>
      api<HomeDay>(`/api/home?market=${id}`).then(
        (d) => {
          if (!live) return;
          setDay(d);
          void saveDay(`home-${id}`, d);
        },
        async (e) => {
          // No network: what this device got last, with the time it was checked.
          const saved = noAnswer(e) ? await savedDay<HomeDay>(`home-${id}`) : null;
          if (live) setDay((had) => (had && had !== "failed" ? had : (saved ?? "failed")));
        },
      );
    void load();
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), slower(AGAIN_MS));
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [api, id]);
  const got = day && day !== "failed" && day.market === id ? day : null;
  // The player reads these lines too.
  useEffect(() => {
    onLines?.(got ? { title: marketName(id, lang), lines: homeLines(got, t, lang, Date.now()) } : null);
    return () => onLines?.(null);
  }, [got, id, t, lang, onLines]);
  return (
    <section className={`card day-card home-block${day ? "" : ` home-wait${id === "vn" ? " home-vn" : ""}`}`} id={storyDomId("day")} data-place="day" aria-labelledby="home-h">
      <div className="home-head">
        <h2 className="card-title" id="home-h">
          <IconFlag /> {t("home.title")}
        </h2>
        <HomeSelect value={id} onPick={pick} labelledBy="home-h" />
      </div>
      {home === "auto" && (
        <p className="home-guess">
          <span>{t("home.guess", { market: marketName(id, lang) })}</span>
          <button className="meta-link" onClick={() => pick(id)}>
            {t("home.keep")}
          </button>
        </p>
      )}
      {reading !== "calm" && <HomeClock id={id} now={now} />}
      {day === "failed" ? <p className="muted">{t("vd.failed")}</p> : got && <HomeBody day={got} now={now} calm={reading === "calm"} full={reading === "full"} short={!!short} onTab={onTab} onTicker={onTicker} />}
    </section>
  );
}

/** Open or closed, and when that changes. It needs no answer from the server, so it is there first and stays when the numbers do not come. */
function HomeClock({ id, now }: { id: HomeId; now: number }) {
  const { t, lang, marketTime } = usePrefs();
  const { mode } = useAccount();
  const { tz } = HOME_MARKETS[id];
  const clock = homeClock(id, now);
  return (
    <>
      <p className="home-clock">
        {t(`home.${clock.state}`, { time: marketTime(clock.at, tz, { day: true }) })} <a href={todayPath({ market: id, lang })}>{t("cal.day")}</a>
        {/* V_49: on the days without trading, the week that is over. */}
        {mode === "multi" && new Date(now).getUTCDay() % 6 === 0 && <> · <a href={`/week?lang=${lang}`}>{t("week.link")}</a></>}
      </p>
      <Closures timeZone={tz} today={localNow(now, tz).date} nextOnly />
    </>
  );
}

function HomeBody({ day, now, calm, full, short, onTab, onTicker }: { day: HomeDay; now: number; calm: boolean; full: boolean; short: boolean; onTab: (s: SectionId) => void; onTicker: (symbol: string) => void }) {
  const { t, lang, marketTime } = usePrefs();
  const [openTerm, termSheet] = useTermSheet();
  const { tz, money, companies } = HOME_MARKETS[day.market];
  const lines = homeLines(day, t, lang, now);
  const missing = homeMissing(day, t, lang);
  const tab = TAB_OF[day.market];
  if (calm)
    return (
      <>
        {lines.map((l) => (
          <p className="day-text" key={l.id}>
            {l.text[0]}
          </p>
        ))}
        {missing && <p className="day-src">{missing}</p>}
      </>
    );
  // On phones the block stays short, the news below it matters more: the foot goes into the last part that opens, and the tab bar already leads to the market's own tab.
  const phone = short && !full;
  const inside = phone && !!day.companies;
  const foot = (
    <div className="home-foot">
      <p className="day-src">{t("vd.asof", { time: marketTime(day.at, tz) })}</p>
      <a className="meta-link" href={`/api/home/ics?${new URLSearchParams({ market: day.market, lang })}`}>
        {t("home.ics")}
      </a>
      {tab && !phone && (
        <button className="meta-link" onClick={() => onTab(tab)}>
          {t("home.tab", { tab: t(`sec.${tab}`) })} <IconArrow />
        </button>
      )}
    </div>
  );
  return (
    <>
      <div className="day-rows">
        {lines.map((l) => (
          <Row
            key={l.id}
            fold={phone && l.id !== "index"}
            label={l.label}
            term={
              <TermLink id={l.term} onTerm={openTerm}>
                {l.label}
              </TermLink>
            }
            value={
              <p className="day-value">
                {l.value} <small className={tone(l.move)}>{signed(l.move, lang)}</small>
              </p>
            }
          >
            <p className="day-text">{l.text.join(" ")}</p>
            <p className="day-src">
              {l.day} · {l.source}
            </p>
          </Row>
        ))}
        <HomeHeadlines day={day} first={full ? undefined : phone ? 2 : FIRST_NEWS} />
        {day.companies && (
          <Row fold={phone} label={t("home.companies")}>
            <ul className="home-firms">
              {day.companies.map((c) => (
                <li key={c.symbol}>
                  <StockLink symbol={c.symbol} onQuick={onTicker}>
                    <span>{localName(c.symbol, c.name, lang)}</span>
                    <span className={`num ${tone(c.changePct)}`}>{signed(c.changePct, lang)}</span>
                  </StockLink>
                </li>
              ))}
            </ul>
            <p className="day-src">{sayWith(t)(companies[0][0].endsWith(".VN") || day.market === "us" ? "home.shares" : "home.nyse", { day: homeDate(day.companies[0].session, lang) })} {day.companiesFrom}</p>
            {inside && foot}
          </Row>
        )}
      </div>
      {!money && <p className="day-src">{t("home.noMoney")}</p>}
      {missing && <p className="day-src">{missing}</p>}
      {!inside && foot}
      {termSheet}
    </>
  );
}

/** One part of the block. On phones (`fold`) only its name and number, the rest behind a tap. */
function Row({ fold, label, term, value, children }: { fold: boolean; label: string; term?: ReactNode; value?: ReactNode; children: ReactNode }) {
  if (fold)
    return (
      <details className="day-row day-short">
        <summary>
          <h3>{label}</h3>
          <span className="day-open">{value}</span>
        </summary>
        {term && <p className="day-src">{term}</p>}
        {children}
      </details>
    );
  return (
    <div className="day-row">
      <div className="day-head">
        <h3>{term ?? label}</h3>
        {value}
      </div>
      {children}
    </div>
  );
}

function HomeHeadlines({ day, first: some }: { day: HomeDay; first?: number }) {
  const { t, lang } = usePrefs();
  const news = day.news ?? [];
  // A source that did not answer is named under "No number right now"; a market without one says why.
  if (!news.length && day.missing.includes("news")) return null;
  const first = some ?? news.length;
  const list = (items: typeof news) => (
    <ul className="home-news">
      {items.map((n) => (
        <li key={n.link}>
          <a href={n.link} target="_blank" rel="noopener noreferrer" lang={n.lang}>
            {n.title}
          </a>
          <span className="day-src">
            {n.source} · {relTime(n.at, lang)}
          </span>
        </li>
      ))}
    </ul>
  );
  const theirs = news[0]?.lang;
  return (
    <div className="day-row">
      <h3>{t("news.title")}</h3>
      {!news.length ? (
        <p className="day-src">{t(day.news ? "home.quiet" : "home.noNews")}</p>
      ) : (
        <>
          {theirs.split("-")[0] !== lang && <p className="day-src">{t("home.inLang", { language: new Intl.DisplayNames([langInfo(lang).locale], { type: "language" }).of(theirs) ?? theirs })}</p>}
          {list(news.slice(0, first))}
          {news.length > first && (
            <details className="day-fold">
              <summary>
                <span className="day-open">{t("home.more")}</span>
              </summary>
              {list(news.slice(first))}
            </details>
          )}
        </>
      )}
    </div>
  );
}
