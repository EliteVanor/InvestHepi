/**
 * V_42: the next 24 hours on the stock markets. The page holds only words; the line is made on the device (today/line.ts), so it opens at once
 * and again without a network. A password app shows it too: its numbers ask for the password like every other. The market is in the address.
 */
import { ReadIn } from "@/components/page-langs";
import "../styles/long.css";
import "../styles/today.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { StockActions } from "@/components/stock-actions";
import { TodayPage } from "@/components/today-view";
import { isHomeId, type HomeId } from "@/lib/home-id";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { pageMeta } from "@/lib/page-meta";
import { STOCK_WORDS } from "@/lib/stock/words";
import { pageLang } from "@/lib/page-lang";
import { publicReading } from "@/lib/stories/page";
import { termsIn } from "@/lib/terms/all";
import { todayPath } from "@/lib/today/path";
import { TERM_OF } from "@/lib/today/view";
import { TODAY_WORDS } from "@/lib/today/words";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function read({ searchParams }: Props): Promise<{ lang: LangCode; market: HomeId | null }> {
  const q = await searchParams;
  return { lang: pageLang(q, (await headers()).get("accept-language")), market: isHomeId(q.market) ? q.market : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, market } = await read(props);
  const w = TODAY_WORDS[lang];
  return pageMeta({ lang, at: (l) => todayPath({ market, lang: l }), title: w.title, description: w.intro });
}

export default async function TodayServerPage(props: Props) {
  const { lang, market } = await read(props);
  const t = makeT(lang);
  const w = TODAY_WORDS[lang];
  const { cash, shares, bonus } = STOCK_WORDS[lang];
  const { terms } = termsIn(lang);
  return (
    <main className="legal story-page today-page" lang={lang}>
      {publicReading() && <KeepPage />}
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back" data-back>
          ← {t("sp.back")}
        </a>
        <ReadIn lang={lang} />
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <TodayPage lang={lang} market={market} w={w} dividend={{ cash, shares, bonus }} terms={Object.fromEntries([...new Set([...Object.values(TERM_OF), "federal-reserve" as const, "moving-average" as const])].map((id) => [id, terms[id].name]))} open={publicReading()}>
        <p className="story-trust">{w.advice}</p>
      </TodayPage>
      <StockActions title={w.title} text={w.intro} url={null} lang={lang} words={{ share: t("nav.share"), copied: t("nav.copied"), print: t("sp.print") }} />
      <GuideFoot lang={lang} on="today" />
    </main>
  );
}
