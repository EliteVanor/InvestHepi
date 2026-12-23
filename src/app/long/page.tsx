/**
 * V_40: today's move at its real size. The page itself holds only words; the browser asks for the numbers (/api/long), so it opens
 * at once, and opens again without a network. A password app shows it too: the page holds no news, and its numbers ask for the password like every other. What it shows is in its address, to come back to or to send on. An amount of money is not.
 */
import "../styles/long.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { LongPage, type LongAsk } from "@/components/long-view";
import { StockActions } from "@/components/stock-actions";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { isLongId, isMoney, isPeriod, isStart, longPath } from "@/lib/long/series";
import { LONG_WORDS } from "@/lib/long/words";
import { pageMeta } from "@/lib/page-meta";
import { pageLang, publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function read({ searchParams }: Props): Promise<{ lang: LangCode; ask: LongAsk; named: boolean }> {
  const q = await searchParams;
  const lang = pageLang(typeof q.lang === "string" ? q.lang : undefined, (await headers()).get("accept-language"), isLang) as LangCode;
  const i = isLongId(q.i) ? q.i : lang === "vi" ? "vnindex" : "sp500";
  return { lang, named: isLongId(q.i), ask: { i, beside: isLongId(q.with) && q.with !== i ? q.with : null, y: isPeriod(q.y) ? q.y : "10", money: isMoney(q.in) ? q.in : "USD", start: isStart(q.from) ? q.from : null } };
}
const pathOf = (a: LongAsk, lang: string, named = true) => longPath({ lang, ...(named ? { i: a.i, beside: a.beside ?? undefined, y: a.y, money: a.money === "USD" ? undefined : a.money, start: a.start ?? undefined } : {}) });

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, ask, named } = await read(props);
  const w = LONG_WORDS[lang];
  return pageMeta({ lang, at: (l) => pathOf(ask, l, named), title: named ? `${w.name[ask.i]}: ${w.title}` : w.title, description: w.intro, image: `/long/image${pathOf(ask, lang).slice("/long".length)}` });
}

export default async function LongViewPage(props: Props) {
  const { lang, ask } = await read(props);
  const t = makeT(lang);
  const w = LONG_WORDS[lang];
  return (
    <main className="legal story-page long-page" lang={lang}>
      {publicReading() && <KeepPage />}
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back" data-back>
          ← {t("sp.back")}
        </a>
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <LongPage ask={ask} lang={lang} w={w}>
        <p className="story-trust">{w.advice}</p>
      </LongPage>
      <StockActions title={w.title} text={w.intro} url={null} picture={w.picture} lang={lang} words={{ share: t("nav.share"), copied: t("nav.copied"), print: t("sp.print") }} />
      <GuideFoot lang={lang} on="long" />
    </main>
  );
}
