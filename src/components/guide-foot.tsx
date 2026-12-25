import { PageLangs } from "./page-langs";
import { makeT } from "@/lib/i18n";
import { guideIn } from "@/lib/guide/all";
import { HOW } from "@/lib/how/words";
import type { LangCode } from "@/lib/languages";
import { LONG_WORDS } from "@/lib/long/words";
import { publicReading } from "@/lib/stories/page";
import { TODAY_WORDS } from "@/lib/today/words";
import { WEEK_WORDS } from "@/lib/week/words";

/** The foot of the pages for beginners: each names the others. */
export function GuideFoot({ lang, on }: { lang: LangCode; on: "start" | "safe" | "long" | "today" | "search" | "how" | "corrections" | "outlets" | "week" }) {
  const t = makeT(lang);
  const g = guideIn(lang);
  // Search and the week do not exist where reading needs a password.
  const open = publicReading();
  return (
    <>
    <PageLangs lang={lang} />
    <footer className="legal-foot">
      {open && on !== "search" && <><a href={`/search?lang=${lang}`}>{t("search.title")}</a> · </>}
      {on !== "today" && <><a href={`/today?lang=${lang}`}>{TODAY_WORDS[lang].title}</a> · </>}
      {open && on !== "week" && <><a href={`/week?lang=${lang}`}>{WEEK_WORDS[lang].title}</a> · </>}
      {on !== "long" && <><a href={`/long?lang=${lang}`}>{LONG_WORDS[lang].title}</a> · </>}
      {on !== "start" && <><a href={`/start?lang=${lang}`}>{g.start.title}</a> · </>}
      {on !== "safe" && <><a href={`/safe?lang=${lang}`}>{g.safe.title}</a> · </>}
      <a href={`/learn?lang=${lang}`}>{t("term.all")}</a> · {on !== "how" && <><a href={`/how?lang=${lang}`}>{HOW[lang].title}</a> · </>}<a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
    </footer>
    </>
  );
}
