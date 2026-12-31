"use client";

/** V_40: after a fall of 2% or more in a day, a way to see past falls, above the predictions. It says what happened and where to look, never what to do. */
import { localName } from "@/lib/home-markets";
import { langInfo } from "@/lib/languages";
import { longOf, longPath } from "@/lib/long/series";
import type { Quote } from "@/lib/types";
import { usePrefs } from "./prefs";
import { symLabel } from "./primitives";
import { numFmt } from "@/lib/intl";

export function LongOffer({ quote }: { quote: Quote }) {
  const { t, lang } = usePrefs();
  const i = longOf(quote.symbol);
  if (!i) return null;
  return (
    <p className="card long-offer">
      <a href={longPath({ i, lang })}>
        <b>{localName(quote.symbol, symLabel(quote.symbol), lang)}</b>: {t("long.offer", { p: numFmt(langInfo(lang).locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(quote.changePct) / 100) })} ›
      </a>
    </p>
  );
}
