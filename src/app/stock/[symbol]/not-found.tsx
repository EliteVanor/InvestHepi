import "../../styles/stock.css";
import { headers } from "next/headers";
import { isLang, type LangCode } from "@/lib/languages";
import { STOCK_WORDS } from "@/lib/stock/words";
import { pageLang } from "@/lib/stories/page";
import { StockFind } from "@/components/stock-find";

/** A symbol no source knows: a real 404, with a way on. */
export default async function StockGone() {
  const lang = pageLang(undefined, (await headers()).get("accept-language"), isLang) as LangCode;
  const w = STOCK_WORDS[lang];
  return (
    <main className="legal story-page" lang={lang}>
      <a href="/" className="legal-back">
        ← InvestHepi
      </a>
      <h1>{w.gone}</h1>
      <p>{w.goneBody}</p>
      <StockFind lang={lang} label={w.compareWith.replace("{s}", "PNJ.VN")} go={w.find} />
    </main>
  );
}
