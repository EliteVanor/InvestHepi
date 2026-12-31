/** V_34: how to put the app on a home screen. The reader's own kind of phone is open, the others fold. No store, no script needed. */
import { PageLangs, PageTop } from "@/components/page-langs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { ChosenLang } from "@/components/chosen-lang";
import { appUrl } from "@/lib/app-url";
import { makeT } from "@/lib/i18n";
import { DEVICES, deviceOf, INSTALL } from "@/lib/install-words";
import { LANGUAGES } from "@/lib/languages";
import { askedLang, type LangProps } from "@/lib/page-ask";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: LangProps): Promise<Metadata> {
  const lang = await askedLang(props.searchParams);
  const at = (l: string) => `/install?lang=${l}`;
  return {
    title: INSTALL[lang].title,
    description: INSTALL[lang].intro,
    ...(appUrl() ? { alternates: { canonical: at(lang), languages: Object.fromEntries(LANGUAGES.map((l) => [l.code, at(l.code)])) } } : {}),
  };
}

export default async function InstallPage(props: LangProps) {
  const lang = await askedLang(props.searchParams);
  const t = makeT(lang);
  const w = INSTALL[lang];
  const mine = deviceOf((await headers()).get("user-agent") ?? "");
  return (
    <main className="legal story-page" lang={lang}>
      <ChosenLang lang={lang} />
      <PageTop lang={lang} />
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      {DEVICES.map((d) => (
        <details key={d} className="how" open={d === mine}>
          <summary>{w.names[d]}</summary>
          <ol>
            {w.steps[d].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </details>
      ))}
      <p className="legal-updated">{w.note}</p>
      <PageLangs lang={lang} />
      <footer className="legal-foot">
        <a href={lang === "vi" ? "/about?lang=vi" : "/about"}>{t("foot.about")}</a> · <a href="/privacy">{t("foot.privacy")}</a> · <a href="/terms">{t("foot.terms")}</a> · <a href="/">InvestHepi</a>
      </footer>
    </main>
  );
}
