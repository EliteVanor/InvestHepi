"use client";

/** The ⌘K command palette. */
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { MOST_TYPED, type Kind, type Row } from "@/lib/find/types";
import { searchPath } from "@/lib/find/path";
import { findWords, kindName } from "@/lib/find/words";
import { type SectionId } from "@/lib/types";
import { goTo } from "./find-results";
import { IconBolt, IconBook, IconBookmark, IconCalendar, IconChart, IconEye, IconFlag, IconGear, IconGlobe, IconMoon, IconNews, IconRefresh, IconSearch, IconSparkles, IconStar, IconTarget } from "./Icons";
import { usePrefs } from "./prefs";
import { useStockPages } from "./stock-link";
import { useFind } from "./use-search";
import { dateFmt } from "@/lib/intl";

const ICON: Record<Kind, ReactNode> = { day: <IconCalendar />, word: <IconBook />, company: <IconChart />, page: <IconEye />, calendar: <IconCalendar />, story: <IconNews />, headline: <IconNews /> };
/** The palette is for a quick jump: a few of each kind, the rest on /search. */
const OF_EACH = 4;

export interface PaletteActions {
  section: (s: SectionId) => void;
  ticker: (s: string) => void;
  ask: (q?: string) => void;
  catchup: () => void;
  /** Only for the admin: briefings refresh on a schedule. */
  refresh?: () => void;
  theme: () => void;
  track: () => void;
  saved: () => void;
  settings: (tab?: "general" | "interests" | "holdings" | "status" | "alerts") => void;
}

interface Item {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: ReactNode;
  run: () => void;
  keywords?: string;
  lang?: string;
}

export function CommandPalette({ onClose, tickers, actions, readOnly }: { onClose: () => void; tickers: string[]; actions: PaletteActions; readOnly?: boolean }) {
  const { t, lang } = usePrefs();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  // Everything the search finds, the best kind first (V_44).
  const { found, loading } = useFind(q, { least: 2 });
  const pages = useStockPages();

  const items = useMemo<Item[]>(() => {
    const query = q.trim();
    const g = { sec: t("cmd.sections"), tk: t("cmd.tickers"), act: t("cmd.actions") };
    const base: Item[] = [
      { id: "s-i", group: g.sec, label: t("sec.interests"), sub: "1", icon: <IconStar />, run: () => actions.section("interests") },
      { id: "s-w", group: g.sec, label: t("sec.world"), sub: "2", icon: <IconGlobe />, run: () => actions.section("world") },
      { id: "s-u", group: g.sec, label: t("sec.us"), sub: "3", icon: <IconFlag />, run: () => actions.section("us") },
      ...tickers.map((s) => ({ id: `t-${s}`, group: g.tk, label: t("cmd.chart", { s }), sub: s, icon: <IconChart />, run: () => actions.ticker(s), keywords: s })),
      { id: "a-catch", group: g.act, label: t("sc.catchup"), sub: "C", icon: <IconBolt />, run: actions.catchup },
      { id: "a-ask", group: g.act, label: t("ask.title"), sub: "A", icon: <IconSparkles />, run: () => actions.ask() },
      ...(actions.refresh ? [{ id: "a-refresh", group: g.act, label: t("nav.refresh"), sub: "R", icon: <IconRefresh />, run: actions.refresh }] : []),
      { id: "a-track", group: g.act, label: t("nav.track"), sub: "T", icon: <IconTarget />, run: actions.track },
      { id: "a-alerts", group: g.act, label: t("set.alerts"), icon: <IconBolt />, run: () => actions.settings("alerts") },
      { id: "a-int", group: g.act, label: t("set.interests"), icon: <IconStar />, run: () => actions.settings("interests") },
      { id: "a-hold", group: g.act, label: t("pf.title"), icon: <IconChart />, run: () => actions.settings("holdings") },
      { id: "a-saved", group: g.act, label: t("save.open"), icon: <IconBookmark />, run: actions.saved },
      { id: "a-learn", group: g.act, label: t("term.all"), icon: <IconBook />, run: () => window.location.assign(`/learn?lang=${lang}`) },
      { id: "a-long", group: g.act, label: t("long.title"), icon: <IconChart />, run: () => window.location.assign(`/long?lang=${lang}`) },
      { id: "a-theme", group: g.act, label: t("cmd.theme"), sub: "D", icon: <IconMoon />, run: actions.theme },
      { id: "a-set", group: g.act, label: t("nav.settings"), icon: <IconGear />, run: () => actions.settings() },
    ];
    if (readOnly) {
      const ownerOnlyIds = new Set(["a-ask", "a-refresh", "a-alerts", "a-int", "a-hold"]);
      for (let k = base.length - 1; k >= 0; k--) if (ownerOnlyIds.has(base[k].id)) base.splice(k, 1);
    }
    if (!query) return base;
    const needle = query.toLowerCase();
    const matches = base.filter((i) => `${i.label} ${i.keywords ?? ""}`.toLowerCase().includes(needle));
    const extra: Item[] = [];
    const shownSyms = new Set(matches.map((m) => m.keywords));
    const w = findWords(t);
    const row = (r: Row, kind: Kind, group: string) => {
      if (r.hit && shownSyms.has(r.hit.symbol)) return;
      const day = r.date && r.id !== r.date ? dateFmt(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${r.date}T12:00:00Z`)) : undefined;
      extra.push({ id: `${kind}-${r.id}`, group, label: r.title, sub: r.hit?.symbol ?? day, lang: r.lang, icon: ICON[kind], run: () => (r.hit ? actions.ticker(r.hit.symbol) : goTo(r)) });
    };
    for (const g of found?.groups ?? []) for (const r of g.rows.slice(0, OF_EACH)) row(r, g.kind, found!.near ? w.near : kindName(g.kind, w));
    for (const r of found?.closest ?? []) row(r, r.hit ? "company" : "word", w.closest);
    // The bare symbol only when the search found nothing: "VN-Index" typed out is not a symbol called VN-INDEX.
    if (found && !loading && !found.groups.length && /^[A-Za-z.^=\-]{1,10}$/.test(query) && !shownSyms.has(query.toUpperCase())) {
      const s = query.toUpperCase();
      extra.push({ id: `t-any-${s}`, group: g.tk, label: t("cmd.chart", { s }), sub: s, icon: <IconChart />, run: () => actions.ticker(s) });
    }
    if (!readOnly) extra.push({ id: "q-ask", group: g.act, label: t("cmd.ask", { q: query }), icon: <IconSparkles />, run: () => actions.ask(query) });
    if (pages) extra.push({ id: "q-all", group: g.act, label: w.all, icon: <IconSearch />, run: () => window.location.assign(searchPath(query, lang)) });
    // One header per group: what the palette itself has first, then what was found in its own order, then the actions.
    const order = [g.sec, g.tk, ...extra.map((x) => x.group).filter((x) => x !== g.act && x !== g.tk), g.act];
    return [...matches, ...extra].map((it, i) => ({ it, i })).sort((a, b) => order.indexOf(a.it.group) - order.indexOf(b.it.group) || a.i - b.i).map((x) => x.it);
  }, [q, t, tickers, actions, found, loading, readOnly, pages, lang]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const run = (i: number) => {
    const it = items[i];
    if (!it) return;
    onClose();
    setTimeout(it.run, 0);
  };

  let lastGroup = "";
  return (
    <div className="palette-scrim" onClick={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t("sc.palette")} onClick={(e) => e.stopPropagation()}>
        <div className="palette-input">
          <IconSearch />
          <input
            autoFocus
            maxLength={MOST_TYPED}
            role="combobox"
            aria-expanded={items.length > 0}
            aria-controls="palette-list"
            aria-activedescendant={items[sel] ? `palette-${sel}` : undefined}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("cmd.placeholder")}
            aria-label={t("cmd.placeholder")}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(items.length - 1, s + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                run(sel);
              } else if (e.key === "Escape") onClose();
            }}
          />
        </div>
        <div className="palette-list" id="palette-list" ref={listRef} role="listbox" aria-label={t("sc.palette")}>
          {items.length === 0 && <div className="palette-group" role="status">{t("cmd.empty")}</div>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? <div className="palette-group" role="presentation">{it.group}</div> : null;
            lastGroup = it.group;
            return (
              <div key={it.id} role="presentation">
                {header}
                <button className="palette-item" id={`palette-${i}`} tabIndex={-1} role="option" aria-selected={i === sel} data-i={i} onMouseMove={() => setSel(i)} onClick={() => run(i)}>
                  <span className="pi-icon">{it.icon}</span>
                  <span className="pi-label" lang={it.lang}>{it.label}</span>
                  {it.sub && <span className="pi-sub">{it.sub}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="palette-foot">{t("cmd.hint")}</div>
      </div>
    </div>
  );
}
