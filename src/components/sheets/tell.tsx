"use client";

/**
 * V_45: "Explain it to..." a friend, my parents or a class (and just the link). The versions come from /api/tell, made by code.
 * A link carries no sign of the sender: it opens in the receiver's language, or in the one picked here for them.
 */
import "../../app/styles/tell.css";
import { useEffect, useId, useState } from "react";
import { LANGUAGES, type LangCode } from "@/lib/languages";
import { langName, linkToSend } from "@/lib/page-lang";
import { appStoryPath, storyUrl, type LinkSection } from "@/lib/stories/link";
import { tellImage } from "@/lib/tell/path";
import type { TellAnswer } from "@/lib/tell/types";
import { IconCheck, IconCopy, IconShare } from "../Icons";
import { useAccount } from "../account";
import { usePrefs } from "../prefs";
import { Sheet } from "../primitives";
import { hasShareSheet, shareText } from "../share";
import { SharePicture } from "../share-picture";

const WAYS = ["friend", "parents", "class", "link"] as const;
type Way = (typeof WAYS)[number];

export function TellSheet({ section, id, title, onClose }: { section: LinkSection; id: string; title: string; onClose: () => void }) {
  const { t, lang, api } = usePrefs();
  const pages = useAccount().mode === "multi";
  const [to, setTo] = useState<Way>("friend");
  const [theirs, setTheirs] = useState<LangCode>(lang);
  const [got, setGot] = useState<{ lang: LangCode; a?: TellAnswer } | null>(null);
  const [ui, setUi] = useState<TellAnswer["words"] | null>(null);
  const [done, setDone] = useState(false);
  const field = useId();
  useEffect(() => {
    let live = true;
    setGot(null);
    api<TellAnswer>(`/api/tell?section=${section}&id=${encodeURIComponent(id)}&lang=${theirs}`).then(
      (a) => {
        if (!live) return;
        setGot({ lang: theirs, a });
        // The sheet speaks the sender's language, whatever the text is in.
        if (theirs === lang) setUi(a.words);
      },
      () => live && setGot({ lang: theirs }),
    );
    return () => void (live = false);
  }, [api, section, id, theirs, lang]);
  const w = ui ?? got?.a?.words;
  const a = got?.a;

  const address = (path: string) => {
    const full = window.location.origin + (pages ? path : appStoryPath(section, id));
    if (!pages) return full;
    if (theirs === lang) return linkToSend(full, lang);
    const u = new URL(full);
    u.searchParams.set("lang", theirs);
    return u.toString();
  };
  const text = to === "link" ? (a?.title ?? title) : a?.text[to];
  const url = () => (a ? address(a.send[to === "link" ? "friend" : to]) : storyUrl(window.location.origin, section, id, { pages, lang }));
  const flash = () => {
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  };
  const send = async () => {
    if ((await shareText({ title: a?.title ?? title, text: text ?? title, url: url() })) === "copied") flash();
  };
  const copy = () => void navigator.clipboard.writeText(`${text ?? title}\n${url()}`).then(flash, () => {});
  const phone = hasShareSheet();

  return (
    <Sheet title={w?.title ?? t("story.share")} onClose={onClose}>
      <div className="tell">
        <p className="tell-of">{title}</p>
        {!w && !got && <p className="muted" role="status">{t("concept.loading")}</p>}
        {w && (
          <>
            <fieldset className="scam-opts tell-to">
              <legend className="sr-only">{w.title}</legend>
              {WAYS.map((x) => (
                <label key={x}>
                  <input type="radio" name={`${field}-to`} checked={to === x} onChange={() => setTo(x)} />
                  <span>
                    <b>{w[x]}</b>
                    <small>{w[`${x}Note`]}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="tell-lang">
              <label htmlFor={`${field}-lang`}>{w.lang}</label>
              <select id={`${field}-lang`} className="input" value={theirs} onChange={(e) => setTheirs(e.target.value as LangCode)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} lang={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {got && !a && <p role="status">{w?.failed ?? t("concept.failed")}</p>}
        {w && (
          <section aria-label={w.preview} aria-busy={!got} className="tell-text" tabIndex={0} lang={a && to !== "link" ? theirs : undefined}>
            {!got ? t("concept.loading") : text ?? title}
          </section>
        )}
        {a && a.written !== theirs && to !== "link" && <p className="muted">{t("sp.otherLang", { lang: langName(theirs, lang), orig: langName(a.written, lang) })}</p>}
        {got && (
          <div className="tell-go">
            <button className="btn-primary" onClick={phone ? send : copy}>
              {done ? <IconCheck /> : phone ? <IconShare /> : <IconCopy />} {done ? t("nav.copied") : ((phone ? w?.send : w?.copy) ?? t("nav.share"))}
            </button>
            {phone && a && (
              <button className="pill-btn" onClick={copy}>
                <IconCopy /> {w!.copy}
              </button>
            )}
            {a && pages && to === "parents" && <SharePicture url={tellImage(section, id, theirs)} name={`investhepi-${section}-${theirs}.png`} words={{ share: w!.picture, failed: t("track.pictureFail") }} />}
            {a && pages && (to === "parents" || to === "class") && (
              <a className="pill-btn" href={`${a.open[to]}${a.open[to].includes("?") ? "&" : "?"}lang=${theirs}`} target="_blank" rel="noreferrer">
                {w!.page}
              </a>
            )}
          </div>
        )}
        <span className="sr-only" role="status">
          {done ? t("nav.copied") : ""}
        </span>
        {w && pages && a && <p className="muted">{theirs === lang ? w.opensOwn : w.opensIn.replace("{l}", langName(theirs, lang))}</p>}
      </div>
    </Sheet>
  );
}
