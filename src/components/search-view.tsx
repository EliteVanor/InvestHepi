"use client";

/** V_44: /search. The words and filters live in the address after "#", so going back brings them back and no server sees them. */
import { useEffect, useState } from "react";
import { readSearch, searchPath } from "@/lib/find/path";
import { MOST_TYPED, SPANS, type Span } from "@/lib/find/types";
import type { FindWords } from "@/lib/find/words";
import type { LangCode } from "@/lib/languages";
import { LINK_SECTIONS, linkSection, type LinkSection } from "@/lib/stories/link";
import { FindResults, flatRows } from "./find-results";
import { IconSearch } from "./Icons";
import { PrefsProvider, usePrefs } from "./prefs";
import { useFind } from "./use-search";

interface Props {
  lang: LangCode;
  w: FindWords;
  label: string;
  placeholder: string;
  count: string;
  sections: Record<LinkSection, string>;
}

export function SearchPage(p: Props) {
  return (
    <PrefsProvider lang={p.lang}>
      <Search {...p} />
    </PrefsProvider>
  );
}

function Search({ lang, w, label, placeholder, count, sections }: Props) {
  const { ready, tz } = usePrefs();
  const [q, setQ] = useState("");
  const [market, setMarket] = useState<LinkSection | "">("");
  const [days, setDays] = useState<Span | 0>(0);
  const [read, setRead] = useState(false);
  useEffect(() => {
    const take = () => {
      const a = readSearch(window.location.search, window.location.hash);
      setQ(a.q);
      setMarket(linkSection(a.market) ?? "");
      setDays(SPANS.find((n) => n === a.days) ?? 0);
    };
    take();
    setRead(true);
    window.addEventListener("hashchange", take);
    return () => window.removeEventListener("hashchange", take);
  }, []);
  useEffect(() => {
    if (!read) return;
    // Opened without a language: it stays that way, because the copy for days without a network is kept under that address.
    const to = searchPath(q, lang, { section: market, days });
    window.history.replaceState(window.history.state, "", new URLSearchParams(window.location.search).has("lang") ? to : to.replace(/\?lang=\w+/, ""));
  }, [read, q, market, days, lang]);
  // Without a network the word list still answers: its files are fetched while there is one.
  useEffect(() => {
    const id = setTimeout(() => void import("@/lib/find/offline").then((m) => m.findOffline("", lang)).catch(() => {}), 3000);
    return () => clearTimeout(id);
  }, [lang]);
  const { found, loading, failed } = useFind(ready ? q : "", { ...(market ? { section: market } : {}), ...(days ? { days } : {}) });
  const typed = q.trim();
  const rows = flatRows(found);
  return (
    <>
      <form action="/search" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="ss-field">
          <IconSearch />
          <input type="search" name="q" value={q} placeholder={placeholder} aria-label={label} autoComplete="off" spellCheck={false} enterKeyHint="search" maxLength={MOST_TYPED} onChange={(e) => setQ(e.target.value)} />
          {loading && <span className="ss-spin" aria-hidden="true" />}
        </div>
        <fieldset className="fd-filters">
          <legend>{w.filters}</legend>
          <label>
            <span>{w.market}</span>
            <select value={market} onChange={(e) => setMarket(linkSection(e.target.value) ?? "")}>
              <option value="">{w.any}</option>
              {LINK_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {sections[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{w.when}</span>
            <select value={days || ""} onChange={(e) => setDays(SPANS.find((n) => n === Number(e.target.value)) ?? 0)}>
              <option value="">{w.any}</option>
              {SPANS.map((n) => (
                <option key={n} value={n}>
                  {w[`d${n}`]}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
      </form>
      <p className="sr-only" role="status">
        {typed && found && !loading ? (rows.length ? count.replace("{n}", String(rows.length)).replace("{name}", () => rows[0].title) : w.none.replace("{q}", () => typed)) : ""}
      </p>
      <div aria-busy={loading || (!!typed && !found)}>{typed && found && <FindResults found={found} q={typed} failed={failed} w={w} lang={lang} tz={tz} sections={sections} h="h2" />}</div>
      <p className="story-trust">{w.private}</p>
    </>
  );
}
