import { headers } from "next/headers";
import { makeT } from "@/lib/i18n";
import { isLang, type LangCode } from "@/lib/languages";
import { pageLang } from "@/lib/stories/page";

/** A story link with no card behind it: older than 3 days, mistyped, or never one. Answered with a real 404. */
export default async function StoryGone() {
  const lang = pageLang(undefined, (await headers()).get("accept-language"), isLang) as LangCode;
  const t = makeT(lang);
  return (
    <main className="legal story-page" lang={lang}>
      <a href="/" className="legal-back">
        ← InvestHepi
      </a>
      <h1>{t("sp.gone")}</h1>
      <p>{t("sp.goneBody")}</p>
      <p>
        <a href="/">{t("sp.today")} ›</a>
      </p>
    </main>
  );
}
