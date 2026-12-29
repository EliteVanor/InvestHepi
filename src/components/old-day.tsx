/** V_44: `/day/<date>`, a server page: what was said, what happened next, what was planned. It reads without scripts. */
import { ReadIn } from "./page-langs";
import { GuideFoot } from "./guide-foot";
import { KeepPage } from "./keep-page";
import { calTitle, calWhen } from "./calendar-labels";
import { symName } from "./labels";
import { LinkedText } from "./linked-text";
import { LocalTime, StoryActions } from "./story-page";
import { signed, tone } from "@/lib/home-lines";
import { HOME_MARKETS, localName, marketName } from "@/lib/home-markets";
import { HOME_IDS, type HomeId } from "@/lib/home-id";
import { makeT, type MsgKey } from "@/lib/i18n";
import { langInfo, type LangCode } from "@/lib/languages";
import { addDays } from "@/lib/markets";
import { dayIn } from "@/lib/dates";
import { fillIn as fill } from "@/lib/one-stop";
import { DAY_WORDS } from "@/lib/old-day/words";
import type { Move, OldDay } from "@/lib/old-day/read";
import { STOCK_WORDS } from "@/lib/stock/words";
import { SAID_KEEP_DAYS } from "@/lib/said";
import { stockPath } from "@/lib/stock/path";
import { SYMBOL_LABELS } from "@/lib/symbols";
import type { TermId } from "@/lib/terms/ids";

export const dayPath = (date: string, lang: string) => `/day/${date}?lang=${lang}`;
/** One story is followed for this long on this page; the links to the days around it end with what we keep. */
const FIRST_CALLS = 8;

export function OldDayPage({ d, lang, now = new Date() }: { d: OldDay; lang: LangCode; now?: Date }) {
  const t = makeT(lang);
  const w = DAY_WORDS[lang];
  const sw = STOCK_WORDS[lang];
  const { locale } = langInfo(lang);
  const at = (date: string) => new Date(`${date}T12:00:00Z`);
  const full = (date: string) => new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(at(date));
  const short = (date: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(at(date));
  const brief = (date: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(at(date));
  const names = (l: string[]) => new Intl.ListFormat(locale, { type: "conjunction" }).format(l);
  const today = dayIn("UTC", now);
  const seen = new Set<TermId>();
  const title = full(d.date);
  const main: HomeId[] = [...new Set<HomeId>([HOME_IDS.find((id) => HOME_MARKETS[id].region === locale.slice(-2)) ?? "us", "vn", "us"])];
  const own = d.moves.filter((m) => main.includes(m.id)).sort((a, b) => main.indexOf(a.id) - main.indexOf(b.id));
  const others = d.moves.filter((m) => !main.includes(m.id));
  const missing = HOME_IDS.filter((id) => !d.moves.some((m) => m.id === id));
  const near = (n: number) => {
    const day = addDays(d.date, n);
    return day >= addDays(today, -SAID_KEEP_DAYS) && day <= addDays(today, 7) ? day : null;
  };
  const table = (list: Move[], label: string) => (
    <table className="day-table">
      <thead>
        <tr>
          <th scope="col">
            <span className="sr-only">{label}</span>
          </th>
          <th scope="col">{w.thatDay}</th>
          <th scope="col">{w.since}</th>
        </tr>
      </thead>
      <tbody>
        {list.map((m) => {
          const symbol = HOME_MARKETS[m.id].index;
          const cell = (n: number | undefined, none: string) => (n === undefined ? none : <span className={`num st-${tone(n) || "flat"}`}>{signed(n, lang)}</span>);
          return (
            <tr key={m.id}>
              <th scope="row">
                <a href={stockPath(symbol, lang)}>{localName(symbol, SYMBOL_LABELS[symbol] ?? symbol, lang)}</a> <small>{marketName(m.id, lang)}</small>
              </th>
              <td>{cell(m.day, m.shut ? w.closed : w.wait)}</td>
              <td>
                {cell(m.since, "–")}
                {m.until && <small> {brief(m.until)}</small>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  const ends = (["right", "wrong", "small", "open"] as const).map((e) => [d.calls.filter((c) => c.end === e).length, sw[e]] as const).filter(([n]) => n);
  const call = (c: OldDay["calls"][number], i: number) => (
    <li key={i}>
      {symName(t, c.ticker)}, {c.week ? sw.week : sw.day}: {t(`dir.${c.direction}` as MsgKey)} → <b>{c.end === "closed" ? sw.uncounted : sw[c.end]}</b>
      {c.pct !== undefined && <span className="num"> ({signed(c.pct, lang)})</span>}
    </li>
  );
  const text = [title, ...d.said.flatMap(({ section, day }) => ["", t(`sec.${section}` as MsgKey), ...(day.big ?? []).map((l) => `• ${l}`), ...day.stories.map((s) => `• ${s.title}${s.what ? `: ${s.what}` : ""}`)])].join("\n");
  return (
    <main className="legal story-page day old-day" lang={lang}>
      <KeepPage />
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back" data-back>
          ← {t("sp.back")}
        </a>
        <span className="day-tabs">
          {([[-1, w.before], [1, w.after]] as const).map(([n, label]) => near(n) && (
            <a key={n} href={dayPath(near(n)!, lang)} rel="nofollow" aria-label={`${label}: ${short(near(n)!)}`}>
              {n < 0 ? "← " : ""}{short(near(n)!)}{n > 0 ? " →" : ""}
            </a>
          ))}
        </span>
        <ReadIn lang={lang} />
      </nav>
      <h1>{title}</h1>
      {d.ahead ? (
        <p>{w.ahead}</p>
      ) : (
        <>
          <section aria-labelledby="od-said">
            <h2 id="od-said">{w.said}</h2>
            {d.said.length ? (
              <p className="legal-updated">
                {w.saidNote} {w.clock}
              </p>
            ) : (
              <p className="sp-note">
                {d.down ? w.down : `${w.none} ${w.noneWhy}`} {d.date >= addDays(today, -1) && <a href={`/day/world?lang=${lang}`}>{w.live}</a>}
              </p>
            )}
            {d.said.map(({ section, day, later }) => (
              <section key={section} aria-labelledby={`od-${section}`}>
                <h3 id={`od-${section}`}>{t(`sec.${section}` as MsgKey)}</h3>
                <p className="legal-updated">
                  <LocalTime at={day.at} lang={lang} text={t("sp.written")} />
                </p>
                <div lang={day.lang}>
                  {!!day.big?.length && (
                    <ul className="day-big">
                      {day.big.map((l, i) => (
                        <li key={i}>
                          <LinkedText text={l} textLang={day.lang} lang={lang} seen={seen} max={12} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {day.stories.map((s) => (
                    <section key={s.id} id={`${section}-${s.id}`} tabIndex={-1}>
                      <h4 className="day-title">{s.title}</h4>
                      {s.what && (
                        <p>
                          <LinkedText text={s.what} textLang={day.lang} lang={lang} seen={seen} max={12} />
                        </p>
                      )}
                      {later[s.id] && (
                        <p className="od-later">
                          <b lang={lang}>{fill(w.later, { d: short(later[s.id].date) })}:</b> {later[s.id].text}
                        </p>
                      )}
                      <p className="legal-updated">
                        {s.links?.length
                          ? s.links.map((l, i) => (
                              <span key={l.link}>
                                {i > 0 && " · "}
                                <a href={l.link} rel="noreferrer nofollow">
                                  {l.source}
                                </a>
                              </span>
                            ))
                          : s.outlets.join(" · ")}
                      </p>
                    </section>
                  ))}
                </div>
              </section>
            ))}
          </section>
          <section aria-labelledby="od-next">
            <h2 id="od-next">{w.next}</h2>
            <h3>{w.moves}</h3>
            {d.moves.length ? (
              <>
                {table(own, w.moves)}
                <p className="day-src">
                  {w.sinceNote} {fill(sw.source, { s: "VNDirect" })}
                </p>
                {others.length > 0 && (
                  <details className="day-fold">
                    <summary>
                      <span className="day-open">{w.others}</span>
                    </summary>
                    {table(others, w.others)}
                  </details>
                )}
                {missing.length > 0 && <p className="day-src">{fill(sw.missing, { l: names(missing.map((id) => marketName(id, lang))) })}</p>}
              </>
            ) : (
              <p>{w.noMoves}</p>
            )}
            <h3>{w.calls}</h3>
            {d.calls.length ? (
              <>
                <p>{names(ends.map(([n, e]) => `${n} ${e}`))}</p>
                <ul>{d.calls.slice(0, FIRST_CALLS).map(call)}</ul>
                {d.calls.length > FIRST_CALLS && (
                  <details className="day-fold">
                    <summary>
                      <span className="day-open">+ {d.calls.length - FIRST_CALLS}</span>
                    </summary>
                    <ul>{d.calls.slice(FIRST_CALLS).map(call)}</ul>
                  </details>
                )}
                <p className="day-src">{sw.callsNote}</p>
              </>
            ) : (
              <p>{d.down ? w.down : w.callsNone}</p>
            )}
          </section>
        </>
      )}
      <section aria-labelledby="od-plan">
        <h2 id="od-plan">{w.planned}</h2>
        {d.planned.length > 0 ? (
          <ul>
            {d.planned.map((e) => (
              <li key={e.title}>
                {calTitle(t, e)}
                {e.time && <small> · {calWhen(t, e.time)}</small>}
              </li>
            ))}
          </ul>
        ) : (
          <p>{d.ahead ? w.plannedNone : w.plannedPast}</p>
        )}
        {d.shut.length > 0 && <p>{fill(w.shut, { l: names(d.shut.map((x) => (x.expected ? fill(w.expected, { m: marketName(x.id, lang) }) : marketName(x.id, lang)))) })}</p>}
        {d.early.length > 0 && <p>{fill(w.early, { l: names(d.early.map((x) => `${marketName(x.id, lang)} ${x.at}`)) })}</p>}
        {d.late.length > 0 && <p>{fill(w.late, { l: names(d.late.map((x) => `${marketName(x.id, lang)} ${x.at}`)) })}</p>}
      </section>
      <p>
        <a href={`/search?lang=${lang}`}>{t("search.title")}</a>
      </p>
      {d.said.length > 0 && <p className="story-trust">{t("story.trust")}</p>}
      <StoryActions title={title} text={fill(w.meta, { d: title })} full={text} url={dayPath(d.date, lang)} lang={lang} words={{ share: t("nav.share"), copy: t("sp.copy"), print: t("sp.print"), copied: t("nav.copied") }} />
      <GuideFoot lang={lang} on="search" />
    </main>
  );
}
