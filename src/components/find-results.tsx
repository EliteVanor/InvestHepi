"use client";

/** V_44: what the search found, by kind, the best kind first: the same list in the search sheet and on /search. */
import type { ReactNode } from "react";
import { kindName, lookedLine, type FindWords } from "@/lib/find/words";
import type { Found, Group, Row } from "@/lib/find/types";
import { langInfo } from "@/lib/languages";
import type { SearchHit } from "@/lib/search";
import { symLabel } from "@/lib/symbols";

export const flatRows = (f: Found | null): Row[] => (f ? [...f.groups.flatMap((g) => g.rows), ...f.closest] : []);
export const goTo = (r: Row) => (r.away ? window.open(r.href, "_blank", "noopener,noreferrer") : window.location.assign(r.href));

interface Props {
  found: Found;
  q: string;
  failed: boolean;
  w: FindWords;
  lang: string;
  tz: string;
  sections: Record<"world" | "us" | "vn", string>;
  /** Heading level of the groups. */
  h?: "h2" | "h3";
  /** The row the arrow keys stand on, as a place in `flatRows`. */
  on?: number;
  hover?: (i: number) => void;
  /** Company rows open something else than their page (the sheet). */
  open?: (hit: SearchHit) => void;
  /** Beside a company: its price and the follow button. */
  beside?: (hit: SearchHit) => ReactNode;
  after?: (hit: SearchHit) => ReactNode;
}

export function FindResults(p: Props) {
  const { found: f, w } = p;
  const { locale } = langInfo(p.lang);
  const H = p.h ?? "h3";
  let at = 0;
  const list = (rows: Row[], name: string) => (
    <ul className="ss-list" aria-label={name}>
      {rows.map((r) => {
        const i = at++;
        return <Line key={`${r.id}|${r.href}`} r={r} on={i === p.on} hover={() => p.hover?.(i)} p={p} locale={locale} />;
      })}
    </ul>
  );
  const group = (g: Group) => (
    <section key={g.kind}>
      <H className="ss-section">{kindName(g.kind, w)}</H>
      {list(g.rows, kindName(g.kind, w))}
    </section>
  );
  return (
    <div className="fd-groups">
      {p.failed && <p className="ss-hint">{w.failed}</p>}
      {f.near && <p className="ss-hint">{w.near}</p>}
      {f.groups.map(group)}
      {!f.groups.length && (
        <>
          <p className="ss-empty">{w.none.replace("{q}", () => p.q)}</p>
          {f.closest.length > 0 && (
            <section>
              <H className="ss-section">{w.closest}</H>
              {list(f.closest, w.closest)}
            </section>
          )}
          <p className="ss-hint">{lookedLine(f.looked, w, locale)}</p>
        </>
      )}
      {!f.stored && !p.failed && <p className="ss-hint">{w.unstored}</p>}
    </div>
  );
}

function Line({ r, on, hover, p, locale }: { r: Row; on: boolean; hover: () => void; p: Props; locale: string }) {
  const { hit } = r;
  const code = hit && [symLabel(hit.symbol) === r.title ? "" : symLabel(hit.symbol), hit.type === "INDEX" ? "" : hit.exchange].filter(Boolean).join(" ");
  const inside = hit ? (
    <>
      <span className="ss-main">
        <span className="ss-sym">
          <b>{r.title}</b>
          {code && <span className="ss-ex">{code}</span>}
        </span>
        {r.sub && <span className="ss-name">{r.sub}</span>}
      </span>
      {p.beside?.(hit)}
    </>
  ) : (
    <span className="ss-main">
      <span className="ss-title" lang={r.lang}>
        {r.title}
      </span>
      {(r.sub || r.source || r.date) && <span className={r.sub ? "ss-name ss-two" : "ss-name"}>{r.sub ?? (r.source ? [r.section && p.sections[r.section], r.source, r.at && when(r.at, locale, p.tz)].filter(Boolean).join(" · ") : dayLine(r, p, locale))}</span>}
      {r.away && <span className="sr-only">{p.w.outside}</span>}
    </span>
  );
  return (
    <li>
      <div className={`ss-row${on ? " on" : ""}`} onMouseMove={hover}>
        {hit && p.open ? (
          <button type="button" className="ss-open" onClick={() => p.open!(hit)}>
            {inside}
          </button>
        ) : (
          <a className="ss-open" href={r.href} {...(r.away ? { target: "_blank", rel: "noreferrer" } : {})}>
            {inside}
          </a>
        )}
        {hit && p.after?.(hit)}
      </div>
    </li>
  );
}

/** "14:05" today, "Dec 22" before. */
function when(iso: string, locale: string, timeZone: string) {
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(d);
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale, day(d) === day(new Date()) ? { timeZone, hour: "2-digit", minute: "2-digit" } : { timeZone, day: "numeric", month: "short" }).format(d);
}
/** A calendar row says its date; a day says what its page holds. */
function dayLine(r: Row, p: Props, locale: string) {
  if (r.id === r.date) return r.date! > new Intl.DateTimeFormat("en-CA", { timeZone: p.tz }).format(new Date()) ? p.w.dayNext : p.w.dayPast;
  return new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${r.date}T12:00:00Z`));
}
