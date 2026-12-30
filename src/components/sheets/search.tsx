"use client";

/**
 * The search sheet. V_44: one field for companies, words, days, dates, help pages, stories and headlines (lib/find/), the best kind of
 * answer first. Companies keep their live prices and the round + / ✓ (components/search.tsx) to follow or unfollow.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { MOST_TYPED } from "@/lib/find/types";
import { findWords } from "@/lib/find/words";
import { searchPath } from "@/lib/find/path";
import { levelLabel } from "@/lib/quote-view";
import type { SearchHit } from "@/lib/search";
import { SYMBOL_LABELS } from "@/lib/symbols";
import { FindResults, flatRows, goTo } from "../find-results";
import { IconSearch } from "../Icons";
import { symName } from "../labels";
import { useLiveQuotes } from "../live";
import { usePrefs } from "../prefs";
import { useFind } from "../use-search";
import { Sheet, fmtPct, moveTone, fmtPrice } from "../primitives";
import { FollowButton, type useFollow } from "../search";
import { useOpenStock, useStockPages } from "../stock-link";

const POPULAR: SearchHit[] = [
  { symbol: "AAPL", name: "Apple", region: "intl", type: "EQUITY" },
  { symbol: "NVDA", name: "Nvidia", region: "intl", type: "EQUITY" },
  { symbol: "MSFT", name: "Microsoft", region: "intl", type: "EQUITY" },
  { symbol: "TSLA", name: "Tesla", region: "intl", type: "EQUITY" },
  { symbol: "FPT.VN", name: "FPT", region: "vn", type: "EQUITY", exchange: "HOSE" },
  { symbol: "VCB.VN", name: "Vietcombank", region: "vn", type: "EQUITY", exchange: "HOSE" },
  { symbol: "HPG.VN", name: "Hòa Phát", region: "vn", type: "EQUITY", exchange: "HOSE" },
  { symbol: "VNM.VN", name: "Vinamilk", region: "vn", type: "EQUITY", exchange: "HOSE" },
  { symbol: "^GSPC", name: SYMBOL_LABELS["^GSPC"], region: "intl", type: "INDEX" },
  { symbol: "^VNINDEX.VN", name: SYMBOL_LABELS["^VNINDEX.VN"], region: "vn", type: "INDEX" },
  { symbol: "BTC-USD", name: "Bitcoin", region: "intl", type: "CRYPTOCURRENCY" },
  { symbol: "GC=F", name: "Gold", region: "intl", type: "FUTURE" },
];
const LOOKED = { word: 0, company: 0, page: 0, calendar: 0, story: 0, headline: 0 };

export function StockSearchSheet({ onClose, onOpen, follow, readOnly }: { onClose: () => void; onOpen: (symbol: string) => void; follow: ReturnType<typeof useFollow>; readOnly: boolean }) {
  const { t, lang, tz } = usePrefs();
  const [q, setQ] = useState("");
  const { found, loading, failed } = useFind(q);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const pages = useStockPages();
  const w = useMemo(() => findWords(t), [t]);
  useEffect(() => {
    const id = setTimeout(() => input.current?.focus(), 60);
    return () => clearTimeout(id);
  }, []);
  /** Enter came before the answer: the first result opens as soon as it is there. Another letter takes it back. */
  const early = useRef(false);
  useEffect(() => {
    setSel(0);
    early.current = false;
  }, [q]);

  const typing = q.trim().length > 0;
  // Once something is typed, never show the popular list (a tap mid-search must hit a real result).
  const popular = useMemo(() => {
    const list = lang === "vi" ? [...POPULAR.filter((p) => p.region === "vn"), ...POPULAR.filter((p) => p.region !== "vn")] : POPULAR;
    return { groups: [{ kind: "company" as const, rows: list.map((hit) => ({ id: hit.symbol, title: SYMBOL_LABELS[hit.symbol] ? symName(t, hit.symbol) : hit.name, href: "/", hit })) }], near: false, closest: [], looked: LOOKED, stored: true };
  }, [lang, t]);
  const shown = typing ? found : popular;
  const rows = useMemo(() => flatRows(shown), [shown]);
  const syms = useMemo(() => rows.flatMap((r) => (r.hit ? [r.hit.symbol] : [])).slice(0, 12), [rows]);
  const live = useLiveQuotes(syms);
  const open = useOpenStock(onOpen);
  const go = (i: number) => (rows[i]?.hit ? open(rows[i].hit!.symbol) : rows[i] && goTo(rows[i]));

  useEffect(() => {
    if (!early.current || loading || !found) return;
    early.current = false;
    if (!found.near && found.groups.length) go(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, loading]);

  return (
    <Sheet title={t("search.title")} onClose={onClose} wide>
      <div className="ss-field">
        <IconSearch />
        <input
          ref={input}
          type="search"
          value={q}
          placeholder={t("search.placeholder")}
          aria-label={t("search.title")}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={MOST_TYPED}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown") (e.preventDefault(), setSel((s) => Math.min(rows.length - 1, s + 1)));
            else if (e.key === "ArrowUp") (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
            else if (e.key === "Enter" && typing && (loading || !found)) (e.preventDefault(), (early.current = true));
            else if (e.key === "Enter" && rows[sel]) (e.preventDefault(), go(sel));
          }}
        />
        {loading && <span className="ss-spin" aria-hidden="true" />}
      </div>
      {!typing && <p className="ss-hint">{readOnly ? t("search.signin") : t("search.hint")}</p>}
      {typing && !found && loading && (
        <div className="ss-loading" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 52, marginTop: 8, borderRadius: 12 }} />
          ))}
        </div>
      )}
      <p className="sr-only" role="status">{typing && found && !loading ? (rows[sel] ? t("search.count", { n: rows.length, name: rows[sel].title }) : w.none.replace("{q}", () => q.trim())) : ""}</p>
      {shown && (
        <FindResults
          found={shown}
          q={q.trim()}
          failed={typing && failed}
          w={typing ? w : { ...w, company: t("search.popular") }}
          lang={lang}
          tz={tz}
          sections={{ world: t("sec.world"), us: t("sec.us"), vn: t("sec.vn") }}
          on={sel}
          hover={setSel}
          open={(hit) => open(hit.symbol)}
          beside={(hit) => {
            const l = live.get(hit.symbol);
            return (
              l && (
                <span className="ss-px">
                  <span className="num">{levelLabel(l, { fmt: fmtPrice, via: (etf) => t("strip.viaShort", { etf }) })}</span>
                  <span className={`ss-chg num ${{ up: "up-bg", down: "down-bg", still: "flat-bg" }[moveTone(l.changePct)]}`}>{fmtPct(l.changePct)}</span>
                </span>
              )
            );
          }}
          after={(hit) => <FollowButton symbol={hit.symbol} name={hit.name} region={hit.region} type={hit.type} follow={follow} />}
        />
      )}
      {typing && (
        <p className="ss-hint">
          {pages && (
            <>
              <a className="meta-link" href={searchPath(q, lang)}>
                {w.all}
              </a>
              <br />
            </>
          )}
          {w.private}
        </p>
      )}
    </Sheet>
  );
}
