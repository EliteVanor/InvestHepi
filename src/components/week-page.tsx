/** V_49: `/week`, a server page: one week for somebody who reads once a week. It has an end. It reads without scripts. */
import { calTitle, calWhen } from "./calendar-labels";
import { GuideFoot } from "./guide-foot";
import { KeepPage } from "./keep-page";
import { symName } from "./labels";
import { LinkedText } from "./linked-text";
import { PagePlayer } from "./page-player";
import { StoryActions } from "./story-page";
import { signed, tone } from "@/lib/home-lines";
import { HOME_MARKETS } from "@/lib/home-markets";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo, type LangCode } from "@/lib/languages";
import { addDays } from "@/lib/markets";
import { DAY_WORDS } from "@/lib/old-day/words";
import { fillIn as fill } from "@/lib/one-stop";
import { playWords } from "@/lib/play-queue";
import { stockPath } from "@/lib/stock/path";
import { STOCK_WORDS } from "@/lib/stock/words";
import { storyDomId } from "@/lib/stories/view";
import { termsIn } from "@/lib/terms/all";
import type { TermId } from "@/lib/terms/ids";
import { EARLY_CALLS } from "@/lib/track-view";
import type { Move } from "@/lib/week/math";
import { weekPath } from "@/lib/week/path";
import type { WeekData } from "@/lib/week/read";
import { weekPlay } from "@/lib/week/play";
import { weekEnds, weekFormat, weekGaps, weekMoves, weekShort, weekTitle } from "@/lib/week/view";
import { WEEK_WORDS } from "@/lib/week/words";

const FIRST = 3;

/** `other`: the link to the reader's own language, which needs the request. */
export function WeekPage({ d, lang, oldest, other }: { d: WeekData; lang: LangCode; oldest: string; other?: React.ReactNode }) {
  const t = makeT(lang);
  const w = WEEK_WORDS[lang];
  const dw = DAY_WORDS[lang];
  const sw = STOCK_WORDS[lang];
  const f = weekFormat(lang);
  const { terms } = termsIn(lang);
  const seen = new Set<TermId>();
  const title = weekTitle(d.monday, lang);
  const short = weekShort(d, lang);
  const gaps = weekGaps(d, lang);
  const hasYear = d.moves.some((m) => m.year !== undefined);
  const pct = (n: number) => new Intl.NumberFormat(langInfo(lang).locale, { style: "percent", maximumFractionDigits: 0 }).format(n);
  const cell = (n: number | undefined, none: string) => (n === undefined ? none : <span className={`num st-${tone(n) || "flat"}`}>{signed(n, lang)}</span>);
  const row = (key: string, name: React.ReactNode, m: Move, year = hasYear) => (
    <tr key={key}>
      <th scope="row">{name}</th>
      <td>
        {cell(m.pct, m.shut.length === 5 ? w.shutAll : "–")}
        {m.last && m.last < weekEnds(d.monday) && <small>{f.brief(m.last)}</small>}
      </td>
      {year && <td>{cell(m.year, "–")}</td>}
    </tr>
  );
  const table = (label: string, rows: React.ReactNode, year = hasYear) => (
    <table className="day-table">
      <thead>
        <tr>
          <th scope="col">
            <span className="sr-only">{label}</span>
          </th>
          <th scope="col">{w.week}</th>
          {year && <th scope="col">{w.year}</th>}
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  );
  const market = (m: WeekData["moves"][number]) => row(m.id, <><a href={stockPath(HOME_MARKETS[m.id].index, lang)}>{f.index(m.id)}</a> <small>{f.market(m.id)}</small></>, m);
  const ends = (["right", "wrong", "small", "open"] as const).map((e) => [d.calls.ends[e] ?? 0, sw[e]] as const).filter(([n]) => n);
  const r = d.calls.rate;
  const steps = [[addDays(d.monday, -7), w.before], [addDays(d.monday, 7), w.after]] as const;
  const open = (monday: string) => monday >= oldest && monday <= d.newest;
  const text = [title, "", ...short, "", ...weekMoves(d, lang), ...d.stories.flatMap((s) => ["", t(`sec.${s.section}` as MsgKey), ...s.list.map((x) => `• ${x.title}: ${x.line}`)])].join("\n");
  return (
    <main className="legal story-page day old-day week" lang={lang}>
      <KeepPage />
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back" data-back>
          ← {t("sp.back")}
        </a>
        <span className="day-tabs">
          {steps.map(([monday, label], i) => open(monday) && (
            <a key={monday} href={weekPath(lang, monday)} rel="nofollow">
              {i ? `${label} →` : `← ${label}`}
            </a>
          ))}
        </span>
        {other}
      </nav>
      <h1>{title}</h1>
      <p className="legal-updated sp-screen">{w.intro}</p>
      {!d.over && (
        <p className="sp-note">
          {w.soFar} <a href={weekPath(lang)}>{w.newest}</a>
        </p>
      )}
      <PagePlayer items={weekPlay(d, lang)} lang={lang} words={playWords(t)} />
      <section id={storyDomId("wk-short")} tabIndex={-1} aria-labelledby="wk-short-h">
        <h2 id="wk-short-h">{w.short}</h2>
        {short.map((s) => (
          <p key={s}>{s}</p>
        ))}
        {d.lines.length > 0 && <p className="legal-updated">{w.byAi}</p>}
        {d.lines.map((s) => (
          <section key={s.section} aria-labelledby={`wk-l-${s.section}`}>
            <h3 id={`wk-l-${s.section}`}>{t(`sec.${s.section}` as MsgKey)}</h3>
            <ul className="day-big" lang={s.lang}>
              {s.lines.map((l) => (
                <li key={l}>
                  <LinkedText text={l} textLang={s.lang} lang={lang} seen={seen} max={12} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!short.length && <p>{w.noNumbers}</p>}
      </section>
      <section id={storyDomId("wk-numbers")} tabIndex={-1} aria-labelledby="wk-numbers-h">
        <h2 id="wk-numbers-h">{w.numbers}</h2>
        {d.moves.length > 0 ? (
          <>
            {table(w.numbers, d.moves.slice(0, FIRST).map(market))}
            {d.moves.length > FIRST && (
              <details className="day-fold">
                <summary>
                  <span className="day-open">
                    {dw.others} ({d.moves.length - FIRST})
                  </span>
                </summary>
                {table(dw.others, d.moves.slice(FIRST).map(market))}
              </details>
            )}
            {/* Our source keeps less than a year of these, so they have no second column. */}
            {d.prices.length > 0 && table(w.prices, d.prices.map((p) => row(p.symbol, <a href={stockPath(p.symbol, lang)}>{symName(t, p.symbol)}</a>, p, false)), false)}
            <p className="day-src">
              {hasYear && w.yearNote} {fill(sw.source, { s: "VNDirect" })}
            </p>
            {gaps.shut && <p className="day-src">{gaps.shut}</p>}
            {gaps.lacks && <p className="day-src">{gaps.lacks}</p>}
          </>
        ) : (
          <p>{w.noNumbers}</p>
        )}
      </section>
      <section id={storyDomId("wk-stories")} tabIndex={-1} aria-labelledby="wk-stories-h">
        <h2 id="wk-stories-h">{w.stories}</h2>
        {d.down && <p className="sp-note">{w.down}</p>}
        {!d.down && !d.stories.length && !d.heads.length && <p>{w.none}</p>}
        {d.stories.map((s) => (
          <section key={s.section} aria-labelledby={`wk-s-${s.section}`}>
            <h3 id={`wk-s-${s.section}`}>{t(`sec.${s.section}` as MsgKey)}</h3>
            <ul>
              {s.list.map((x) => (
                <li key={x.id}>
                  <span lang={x.lang}>
                    <a href={x.href}>{x.title}</a>. <LinkedText text={x.line} textLang={x.lang} lang={lang} seen={seen} max={12} />
                  </span>
                  {x.days > 1 && <small> · {fill(w.days, { n: x.days })}</small>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!d.lines.length && d.heads.length > 0 && (
          <>
            <h3>{w.byDay}</h3>
            <dl className="wk-days">
              {[...new Set(d.heads.map((h) => h.date))].map((date) => (
                <div key={date}>
                  <dt>
                    <a href={`/day/${date}?lang=${lang}`}>{f.day(date)}</a>
                  </dt>
                  {d.heads.filter((h) => h.date === date).map((h) => (
                    <dd key={h.section}>
                      {t(`sec.${h.section}` as MsgKey)}: <a href={h.href} lang={h.lang}>{h.title}</a>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </>
        )}
        {d.lost.length > 0 && <p className="day-src">{fill(w.lost, { l: f.list(d.lost.map(f.brief)) })}</p>}
      </section>
      {!d.down && (
        <section aria-labelledby="wk-calls-h">
          <h2 id="wk-calls-h">{w.calls}</h2>
          {d.calls.n > 0 ? (
            <>
              {ends.length > 0 && <p>{f.list(ends.map(([n, e]) => `${n} ${e}`))}</p>}
              {r && (
                <p>
                  {fill(sw.callsRate, { p: pct(r.rate), n: r.n, a: pct(r.low), b: pct(r.high), u: pct(r.base) })} {r.n < EARLY_CALLS && sw.callsFew}
                </p>
              )}
              <p className="day-src">{sw.callsNote}</p>
            </>
          ) : (
            <p>{w.callsNone}</p>
          )}
        </section>
      )}
      <section aria-labelledby="wk-words-h">
        <h2 id="wk-words-h">{w.words}</h2>
        <dl className="wk-words">
          {d.words.map((id) => (
            <div key={id}>
              <dt>
                <a href={`/learn/${id}?lang=${lang}`}>{terms[id].name}</a>
              </dt>
              <dd>{terms[id].plain}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section id={storyDomId("wk-ahead")} tabIndex={-1} aria-labelledby="wk-ahead-h">
        <h2 id="wk-ahead-h">
          {dw.planned}: {f.range(d.ahead.from, d.ahead.to)}
        </h2>
        {d.ahead.days.length > 0 ? (
          <dl className="wk-days">
            {d.ahead.days.map((x) => (
              <div key={x.date}>
                <dt>{f.day(x.date)}</dt>
                {x.events.map((e) => (
                  <dd key={e.title}>
                    {calTitle(t, e)}
                    {e.time && <small> · {calWhen(t, e.time)}</small>}
                  </dd>
                ))}
                {x.shut.length > 0 && <dd>{fill(dw.shut, { l: f.list(x.shut.map((s) => (s.expected ? fill(dw.expected, { m: f.market(s.id) }) : f.market(s.id)))) })}</dd>}
                {x.early.length > 0 && <dd>{fill(dw.early, { l: f.list(x.early.map((s) => `${f.market(s.id)} ${s.at}`)) })}</dd>}
              </div>
            ))}
          </dl>
        ) : (
          <p>{w.quiet}</p>
        )}
      </section>
      <p className="wk-end">
        <b>{w.end}</b> {w.endNote}
      </p>
      <StoryActions title={title} text={fill(w.line, { d: f.range(d.monday, addDays(d.monday, 6)) })} full={text} url={weekPath(lang, d.monday)} lang={lang} words={{ share: t("nav.share"), copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }} />
      <GuideFoot lang={lang} on="week" />
    </main>
  );
}
