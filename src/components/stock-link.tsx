"use client";

/**
 * V_39: a company's name opens its page (`/stock/<symbol>`). Pages are public in accounts mode only (`publicReading`), so a
 * password app, and a reader without a network, get the sheet instead (`onQuick`), which stays the quick look everywhere.
 */
import type { MouseEvent, ReactNode } from "react";
import { stockPath } from "@/lib/stock/path";
import { appStoryPath, type LinkSection } from "@/lib/stories/link";
import { useAccount } from "./account";
import { usePrefs } from "./prefs";

/** Whether names lead to pages here. */
export const useStockPages = () => useAccount().mode === "multi";

/** For a row that is not a link of its own (search results). */
export function useOpenStock(onQuick: (symbol: string) => void): (symbol: string) => void {
  const { lang } = usePrefs();
  const pages = useStockPages();
  return (symbol) => (pages && navigator.onLine ? window.location.assign(stockPath(symbol, lang)) : onQuick(symbol));
}

/** `from`: the story card the name stands in, so "back" returns to that card. */
export function StockLink({ symbol, onQuick, className, from, children }: { symbol: string; onQuick: (symbol: string) => void; className?: string; from?: { section: LinkSection; id: string }; children: ReactNode }) {
  const { lang } = usePrefs();
  if (!useStockPages())
    return (
      <button className={className} onClick={() => onQuick(symbol)}>
        {children}
      </button>
    );
  const go = (e: MouseEvent) => {
    e.stopPropagation();
    if (!navigator.onLine) {
      e.preventDefault();
      onQuick(symbol);
    } else if (from && !e.metaKey && !e.ctrlKey && !e.shiftKey) window.history.replaceState(null, "", appStoryPath(from.section, from.id));
  };
  return (
    <a className={`${className ?? ""} stock-link`} href={stockPath(symbol, lang)} onClick={go}>
      {children}
    </a>
  );
}

/** Today's change beside a name that leads to the page: a tap on it is the quick look (chart and levels in a sheet). */
export function QuickChip({ symbol, name, onQuick, className, children }: { symbol: string; name: string; onQuick: (symbol: string) => void; className: string; children: ReactNode }) {
  const { t } = usePrefs();
  if (!useStockPages()) return <span className={className}>{children}</span>;
  return (
    <button className={`${className} quick-chip`} onClick={() => onQuick(symbol)} title={t("chart.title")}>
      <span className="sr-only">{name} </span>
      {children}
      <span className="sr-only">: {t("chart.title")}</span>
    </button>
  );
}
