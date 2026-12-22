import { makeT } from "@/lib/i18n";
import { guideIn } from "@/lib/guide/all";
import type { LangCode } from "@/lib/languages";

/** The foot of the pages for beginners: each names the other. */
export function GuideFoot({ lang, on }: { lang: LangCode; on: "start" | "safe" }) {
  const t = makeT(lang);
  const g = guideIn(lang);
  return (
    <footer className="legal-foot">
      {on === "safe" ? <a href={`/start?lang=${lang}`}>{g.start.title}</a> : <a href={`/safe?lang=${lang}`}>{g.safe.title}</a>} · <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
    </footer>
  );
}
