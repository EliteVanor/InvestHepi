/**
 * V_39: one page a company: what it does, its price against its market, the news that names it, its dates, and our model's past
 * calls. The server renders what we hold (stock/page.ts) and never asks a price source; the browser asks for the numbers
 * (`/api/stock`). A symbol no source knows is a real 404 (not-found.tsx); one that cannot be checked right now says so.
 */
import { PageLangs, ReadIn } from "@/components/page-langs";
import "../../styles/stock.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { StockActions } from "@/components/stock-actions";
import { StockCompare } from "@/components/stock-compare";
import { StockFind } from "@/components/stock-find";
import { StockPage } from "@/components/stock-page";
import { makeT } from "@/lib/i18n";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { pageMeta } from "@/lib/page-meta";
import { memHit } from "@/lib/ratelimit";
import { WHAT } from "@/lib/stock/industries";
import { stockCalls, stockNews } from "@/lib/stock/page";
import { symbolFrom } from "@/lib/stock/path";
import { stockPath, whoIs, type Who, type WhoRead } from "@/lib/stock/who";
import { PAGE_WORDS } from "@/lib/stories/page-words";
import { STOCK_WORDS } from "@/lib/stock/words";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { exchangeTz } from "@/lib/symbols";
import { dateFmt } from "@/lib/intl";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Props = { params: Promise<{ symbol: string }>; searchParams: Promise<{ lang?: string | string[]; hl?: string | string[]; with?: string | string[] }> };

/** Symbols we do not know are looked up at a source, so many addresses an hour are not. */
const LOOKUPS_PER_MIN = 20;
const who = cache(async (raw: string): Promise<WhoRead> => {
  const h = new Headers(await headers());
  return whoIs(raw, () => memHit("who", new Request("http://page.local", { headers: h }), LOOKUPS_PER_MIN, 60).ok);
});

async function open({ params, searchParams }: Props) {
  if (!publicReading()) notFound();
  const q = await searchParams;
  const beside = q.with;
  const asked = isLang(q.lang) ? q.lang : undefined;
  const lang = pageLang(q, (await headers()).get("accept-language"));
  const symbol = symbolFrom((await params).symbol);
  const r = await who(symbol);
  if (r.kind === "gone") notFound();
  if (r.kind === "moved") redirect(stockPath(r.to, asked));
  let second: Who | null = null;
  if (typeof beside === "string" && r.kind === "ok" && !r.who.delisted) {
    const s = await who(beside.trim().toUpperCase());
    const s2 = s.kind === "moved" ? await who(s.to) : s;
    if (s2.kind === "ok" && s2.who.symbol !== r.who.symbol && !s2.who.delisted) second = s2.who;
  }
  return { symbol, lang, r, second, missed: typeof beside === "string" && !second };
}

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const threadWords = (lang: LangCode) => {
  const { more, expected, asWritten, joined, overDays, dots, noDays } = PAGE_WORDS[lang];
  return { more, expected, asWritten, joined, overDays, dots, noDays };
};
const industryOf = (w: Who, lang: LangCode) => (w.industry ? WHAT[lang][w.industry] : undefined);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { symbol, lang, r } = await open(props);
  const w = STOCK_WORDS[lang];
  if (r.kind !== "ok") return { title: `${symbol} · InvestHepi`, robots: { index: false } };
  const { name } = r.who;
  const code = symbol.replace(/\.VN$/, "");
  const title = name.includes(code) ? name : `${name} (${code})`;
  return { ...pageMeta({ lang, at: (l) => stockPath(symbol, l), title, description: fill(w.meta, { n: name }), image: `${stockPath(symbol)}/image?lang=${lang}` }), ...(r.who.known ? {} : { robots: { index: false } }) };
}

export default async function CompanyPage(props: Props) {
  const { symbol, lang, r, second, missed } = await open(props);
  const w = STOCK_WORDS[lang];
  const t = makeT(lang);
  const top = (
    <nav className="sp-top" aria-label="InvestHepi">
      <a href="/" className="legal-back" data-back>
        ← {w.back}
      </a>
      {r.kind === "ok" && (
        <span className="num">
          {symbol.replace(/\.VN$/, "")}
          {r.who.floor ? ` · ${r.who.floor}` : ""}
        </span>
      )}
      <ReadIn lang={lang} />
    </nav>
  );
  if (r.kind !== "ok")
    return (
      <main className="legal story-page" lang={lang}>
        {top}
        <h1>{w.unsure}</h1>
        <p>{w.unsureBody}</p>
        <StockFind lang={lang} label={fill(w.compareWith, { s: "PNJ.VN" })} go={w.find} />
      </main>
    );
  const it = r.who;
  const what = industryOf(it, lang);
  const day = (d: string) => dateFmt(langInfo(lang).locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  const now = new Date();
  const brief = (x: Who) => ({ symbol: x.symbol, name: x.name, company: x.kind === "company", vn: x.symbol.endsWith(".VN"), us: exchangeTz(x.symbol) === "America/New_York", business: industryOf(x, lang)?.[0] });
  return (
    <main className="legal story-page stock-page" lang={lang}>
      {top}
      <h1>{it.name}</h1>
      {it.full && <p className="legal-updated">{it.full}</p>}
      {it.kind === "market" ? <p className="sp-lead">{w.market}</p> : it.kind === "fund" ? <p className="sp-lead">{w.fund}</p> : what && <p className="sp-lead">{what[1]}</p>}
      {it.delisted ? (
        <>
          <p className="sp-note">{fill(w.left, { d: day(it.delisted) })}</p>
          <StockFind lang={lang} label={fill(w.compareWith, { s: "PNJ.VN" })} go={w.find} />
        </>
      ) : second ? (
        <StockCompare a={brief(it)} b={brief(second)} lang={lang} w={w} />
      ) : (
        <StockPage who={brief(it)} lang={lang} w={w} news={stockNews(it, lang, now)} calls={await stockCalls(symbol, lang, now)} long={threadWords(lang)}>
          {it.kind !== "market" && (
            <section aria-labelledby="st-compare" className="sp-screen">
              <h2 id="st-compare">{w.compare}</h2>
              {missed && <p className="sp-note">{w.gone}</p>}
              <StockFind lang={lang} beside={symbol} label={fill(w.compareWith, { s: symbol.endsWith(".VN") ? (symbol === "FPT.VN" ? "PNJ.VN" : "FPT.VN") : symbol === "MSFT" ? "AAPL" : "MSFT" })} go={w.compareGo} />
            </section>
          )}
        </StockPage>
      )}
      <p className="story-trust">{w.advice}</p>
      <StockActions title={it.name} text={fill(w.meta, { n: it.name })} url={stockPath(symbol, lang)} lang={lang} words={{ share: w.share, copied: t("nav.copied"), print: t("sp.print") }} />
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
