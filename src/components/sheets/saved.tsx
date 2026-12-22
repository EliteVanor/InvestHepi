"use client";

/** V_37: the stories this device keeps, and one file to take them (and the saved headlines) along. */
import { useRef } from "react";
import { langInfo } from "@/lib/languages";
import { safeHttpUrl } from "@/lib/safe-url";
import { FILE_MAX, mergeSaved, readSavedPage, savedPage } from "@/lib/saved-file";
import { SAVED_MAX } from "@/lib/saved-stories";
import { usePrefs } from "../prefs";
import { Sheet } from "../primitives";
import { useSavedStories } from "../saved";
import { giveFile } from "../share";
import { useToast } from "../toast";

export function SavedSheet({ onClose }: { onClose: () => void }) {
  const { t, lang, timeAt, saved: headlines, addSaved } = usePrefs();
  const { saved, remove, replace } = useSavedStories();
  const toast = useToast();
  const pick = useRef<HTMLInputElement>(null);
  const when = (iso: string) => t("save.at", { time: timeAt(iso, { date: true }) });
  const give = async () => {
    const html = savedPage({ stories: saved, headlines }, { lang, title: `InvestHepi: ${t("save.open")}`, headlines: t("save.headlines"), date: when });
    if ((await giveFile(new File([html], "investhepi-saved.html", { type: "text/html" }))) === "failed") toast(t("save.failed"), "error");
  };
  const take = async (file: File | undefined) => {
    if (!file) return;
    const got = file.size > FILE_MAX ? null : readSavedPage(await file.text().catch(() => ""));
    if (!got) return toast(t("save.badFile"), "error");
    const next = mergeSaved(saved, got.stories);
    const have = new Set(saved.map((s) => s.id));
    const stories = next.filter((s) => !have.has(s.id)).length;
    if (stories && !replace(next)) return toast(t("save.failed"), "error");
    const n = stories + addSaved(got.headlines);
    toast(n ? t("save.added", { n }) : t("save.nothingNew"));
  };
  return (
    <Sheet title={t("save.open")} onClose={onClose}>
      <p className="hint">{saved.length ? t("save.hint", { n: SAVED_MAX }) : t("save.empty")}</p>
      {saved.map((s) => (
        <article className="saved-story" key={s.id}>
          <div lang={langInfo(s.lang).code}>
            <h3>{s.title}</h3>
            {s.what && <p>{s.what}</p>}
            {s.why && <p>{s.why}</p>}
          </div>
          {s.links.length > 0 && (
            <ul className="story-sources">
              {s.links.map((l) => (
                <li key={l.link}>
                  <span className="story-outlet">{l.source}</span>
                  <a href={safeHttpUrl(l.link) || undefined} target="_blank" rel="noreferrer">
                    {l.title}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="saved-foot">
            <span>{when(s.savedAt)}</span>
            <button className="meta-link" onClick={() => remove(s.id)}>
              {t("save.drop")}
            </button>
          </p>
        </article>
      ))}
      <div className="saved-story">
        <div className="saved-file">
          {saved.length + headlines.length > 0 && (
            <button className="pill-btn" onClick={give}>
              {t("save.file")}
            </button>
          )}
          <button className="pill-btn" onClick={() => pick.current?.click()}>
            {t("save.fromFile")}
          </button>
        </div>
        <input
          ref={pick}
          type="file"
          accept=".html,text/html"
          hidden
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = ""; // the same file can be picked again
          }}
        />
        <p className="hint">{t("save.fileHint")}</p>
      </div>
    </Sheet>
  );
}
