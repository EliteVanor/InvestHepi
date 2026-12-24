/**
 * V_36: what search engines and chat apps (Zalo, Messenger) read about a public page that exists in 8 languages. A page
 * that sets its own `openGraph` loses the site's picture, so the picture is always named here.
 */
import type { Metadata } from "next";
import { linkToSend } from "./page-lang";
import { appUrl } from "./app-url";
import { LANGUAGES, langInfo, type LangCode } from "./languages";

const SITE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630 };

/** og:url is the address chat apps and Facebook hand on, so it leaves the language to the one who opens it (V_45). `at`: the page's address in a language. `image`: its own 1200x630 picture, else the site's. */
export function pageMeta({ lang, at, title, description, image, type = "website" }: { lang: LangCode; at: (lang: string) => string; title: string; description: string; image?: string; type?: "website" | "article" }): Metadata {
  const images = [image ? { url: image, width: 1200, height: 630 } : SITE_IMAGE];
  return {
    title: `${title} · InvestHepi`,
    description,
    ...(appUrl() ? { alternates: { canonical: at(lang), languages: Object.fromEntries(LANGUAGES.map((l) => [l.code, at(l.code)])) } } : {}),
    openGraph: { type, siteName: "InvestHepi", title, description, url: linkToSend(at(lang), lang), locale: langInfo(lang).locale.replace("-", "_"), images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
