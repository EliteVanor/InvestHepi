/**
 * V_36: "Is this a scam?": eight questions answered on the device, what to do next, and where each country keeps its
 * official list of firms (lib/guide/official.ts). Without scripts the eight signs and the lists are still here.
 */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { GuideFoot } from "@/components/guide-foot";
import { KeepPage } from "@/components/keep-page";
import { ScamCheck, ScamPicture } from "@/components/scam-check";
import { appUrl } from "@/lib/app-url";
import { guideIn } from "@/lib/guide/all";
import { LISTED_ON, officesFor, shownAddress, WORLD, type Office } from "@/lib/guide/official";
import { SIGNS, type Guide } from "@/lib/guide/types";
import { makeT } from "@/lib/i18n";
import { isLang, LANGUAGES, langInfo, type LangCode } from "@/lib/languages";
import { pageLang, publicReading } from "@/lib/stories/page";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

async function langOf({ searchParams }: Props): Promise<LangCode> {
  const q = (await searchParams).lang;
  return pageLang(typeof q === "string" ? q : undefined, (await headers()).get("accept-language"), isLang) as LangCode;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await langOf(props);
  const { title, intro } = guideIn(lang).safe;
  const at = (l: string) => `/safe?lang=${l}`;
  return {
    title: `${title} · InvestHepi`,
    description: intro,
    ...(appUrl() ? { alternates: { canonical: at(lang), languages: Object.fromEntries(LANGUAGES.map((l) => [l.code, at(l.code)])) } } : {}),
    openGraph: { type: "website", siteName: "InvestHepi", title, description: intro, url: at(lang), locale: langInfo(lang).locale.replace("-", "_") },
  };
}

function Country({ office, w, name }: { office: Office; w: Guide["safe"]; name: string }) {
  return (
    <section className="office">
      <h3>{name}</h3>
      <ul>
        {office.links.map((l) => (
          <li key={l.url}>
            <span>
              {w.kinds[l.kind]}: {l.who}
            </span>
            <a href={l.url} target="_blank" rel="noreferrer">
              {shownAddress(l.url)}
            </a>
          </li>
        ))}
        {office.calls.map((c) => (
          <li key={c.number}>
            <span>
              {w.kinds.call}: {c.who}
            </span>
            <a href={`tel:${c.number.replace(/\s|-/g, "").replace("#", "%23")}`}>{c.number}</a>
          </li>
        ))}
        {!office.calls.length && !office.links.some((l) => l.kind === "report") && (
          <li>
            <span>{w.police}</span>
          </li>
        )}
      </ul>
    </section>
  );
}

export default async function SafePage(props: Props) {
  const lang = await langOf(props);
  const w = guideIn(lang).safe;
  const { locale } = langInfo(lang);
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(LISTED_ON));
  const { first, rest } = officesFor(lang);
  const country = (o: Office) => <Country key={o.region} office={o} w={w} name={names.of(o.region) ?? o.region} />;
  return (
    <main className="legal story-page learn" lang={lang}>
      {publicReading() && <KeepPage />}
      <nav className="sp-top" aria-label="InvestHepi">
        <a href="/" className="legal-back">
          ← {makeT(lang)("sp.back")}
        </a>
      </nav>
      <h1>{w.title}</h1>
      <p>{w.intro}</p>
      <ScamCheck words={w} lang={lang} />
      <details className="how safe-paid" id="paid">
        <summary>{w.paid}</summary>
        <ol>
          {w.paidSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </details>
      <details className="how" id="signs">
        <summary>{w.all}</summary>
        <ol>
          {SIGNS.map((s) => (
            <li key={s}>
              <b>{w.signs[s].short}.</b> {w.signs[s].why}
            </li>
          ))}
        </ol>
      </details>
      <ScamPicture words={{ share: w.share, failed: w.shareFailed }} lang={lang} />
      <section className="offices" id="official" aria-labelledby="official-h">
        <h2 id="official-h">{w.official}</h2>
        <p className="legal-updated">
          {w.officialNote.replace("{date}", date)} {w.missing}
        </p>
        {first.map(country)}
        <section className="office">
          <h3>{w.world}</h3>
          <ul>
            <li>
              <span>
                {w.kinds.warn}: {WORLD.who}
              </span>
              <a href={WORLD.url} target="_blank" rel="noreferrer">
                {shownAddress(WORLD.url)}
              </a>
            </li>
          </ul>
        </section>
        <details className="how">
          <summary>{w.others}</summary>
          <div className="offices-more">{rest.map(country)}</div>
        </details>
      </section>
      <GuideFoot lang={lang} on="safe" />
    </main>
  );
}
