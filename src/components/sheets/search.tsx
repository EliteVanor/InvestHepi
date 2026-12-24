"use client";

/**
 * Stock search, Apple Stocks style: one field for US, Vietnamese and global stocks, ETFs and indexes,
 * live prices beside each result, and a round + / ✓ (components/search.tsx) to follow or unfollow.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { levelLabel } from "@/lib/quote-view";
import type { SearchHit } from "@/lib/search";
import { SYMBOL_LABELS, symLabel } from "@/lib/symbols";
import { IconSearch } from "../Icons";
import { useLiveQuotes } from "../live";
import { usePrefs } from "../prefs";
import { Sheet, fmtPct, fmtPrice } from "../primitives";
import { FollowButton, type useFollow } from "../search";
import { useOpenStock } from "../stock-link";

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

export function StockSearchSheet({
  onClose,
  onOpen,
  follow,
  readOnly,
}: {
  onClose: () => void;
  onOpen: (symbol: string) => void;
  follow: ReturnType<typeof useFollow>;
  readOnly: boolean;
}) {
  const { t, api, lang } = usePrefs();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const id = setTimeout(() => input.current?.focus(), 60);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setHits(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const id = setTimeout(() => {
      api<{ hits: SearchHit[] }>(`/api/search?q=${encodeURIComponent(query)}&lang=${lang}`)
        .then((j) => {
          setHits(j.hits);
          setSel(0);
        })
        .catch(() => setHits([]))
        .finally(() => setLoading(false));
    }, 220);
    return () => clearTimeout(id);
  }, [q, api, lang]);

  const typing = q.trim().length > 0;
  // Once something is typed, never show the popular list (a tap mid-search must hit a real result).
  const list = typing ? hits ?? [] : lang === "vi" ? [...POPULAR.filter((p) => p.region === "vn"), ...POPULAR.filter((p) => p.region !== "vn")] : POPULAR;
  const syms = useMemo(() => list.slice(0, 12).map((h) => h.symbol), [list]);
  const live = useLiveQuotes(syms);
  const open = useOpenStock(onOpen);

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
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setSel((s) => Math.min(list.length - 1, s + 1)));
            else if (e.key === "ArrowUp") (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
            else if (e.key === "Enter" && list[sel]) (e.preventDefault(), open(list[sel].symbol));
          }}
        />
        {loading && <span className="ss-spin" aria-hidden="true" />}
      </div>
      <p className="ss-hint">{readOnly ? t("search.signin") : t("search.hint")}</p>
      {!typing && <div className="ss-section">{t("search.popular")}</div>}
      {typing && loading && !hits?.length && (
        <div className="ss-loading" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 52, marginTop: 8, borderRadius: 12 }} />
          ))}
        </div>
      )}
      {typing && hits && hits.length === 0 && !loading && <p className="ss-empty">{t("search.empty")}</p>}
      <p className="sr-only" role="status">{typing && hits ? (hits[sel] ? t("search.count", { n: hits.length, name: hits[sel].name }) : hits.length ? "" : t("search.empty")) : ""}</p>
      <ul className="ss-list" aria-label={t("search.title")}>
        {list.map((h, i) => {
          const l = live.get(h.symbol);
          return (
            <li key={h.symbol}>
              <div className={`ss-row${i === sel ? " on" : ""}`} onMouseMove={() => setSel(i)}>
                <button type="button" className="ss-open" onClick={() => open(h.symbol)}>
                <div className="ss-main">
                  <div className="ss-sym">
                    <b>{symLabel(h.symbol)}</b>
                    {h.region === "vn" && <span className="ss-flag" title={t("sec.vn")}>VN</span>}
                    {(h.exchange || h.type === "INDEX") && <span className="ss-ex">{h.type === "INDEX" ? "Index" : h.exchange}</span>}
                  </div>
                  <div className="ss-name">{h.name}{h.sub && h.sub !== h.name ? <span> · {h.sub}</span> : null}</div>
                </div>
                {l && (
                  <div className="ss-px">
                    <span className="num">{levelLabel(l, { fmt: fmtPrice, via: (etf) => t("strip.viaShort", { etf }) })}</span>
                    <span className={`ss-chg num ${Math.abs(l.changePct) < 0.005 ? "flat-bg" : l.changePct > 0 ? "up-bg" : "down-bg"}`}>{fmtPct(l.changePct)}</span>
                  </div>
                )}
                </button>
                <FollowButton symbol={h.symbol} name={h.name} region={h.region} type={h.type} follow={follow} />
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
