"use client";

/** V_37: the stories this device keeps. */
import { langInfo } from "@/lib/languages";
import { safeHttpUrl } from "@/lib/safe-url";
import { SAVED_MAX } from "@/lib/saved-stories";
import { usePrefs } from "../prefs";
import { Sheet } from "../primitives";
import { useSavedStories } from "../saved";

export function SavedSheet({ onClose }: { onClose: () => void }) {
  const { t, timeAt } = usePrefs();
  const { saved, remove } = useSavedStories();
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
            <span>{t("save.at", { time: timeAt(s.savedAt, { date: true }) })}</span>
            <button className="meta-link" onClick={() => remove(s.id)}>
              {t("save.drop")}
            </button>
          </p>
        </article>
      ))}
    </Sheet>
  );
}
