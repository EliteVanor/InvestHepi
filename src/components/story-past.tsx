"use client";

/** "Similar past event" on an open story card. Loaded with the past-event library when a card opens. */
import { pastView } from "@/lib/stories/past-view";
import type { StoryCard } from "@/lib/stories/types";
import { IconHistory } from "./Icons";
import { usePrefs } from "./prefs";

export function Past({ past }: { past: StoryCard["past"] }) {
  const { t } = usePrefs();
  const v = pastView(past);
  return (
    <div className="analog story-past">
      <div className="analog-label">
        <IconHistory /> {t("story.past")}
        {v.kind === "event" && <> · {v.date}</>}
      </div>
      {v.kind === "none" ? (
        <span className="muted">{t("story.noPast")}</span>
      ) : (
        <>
          <b>{v.event}.</b> {v.move}
          {v.source && (
            <>
              {" "}
              <a href={v.source} target="_blank" rel="noreferrer">
                {t("story.source")}
              </a>
            </>
          )}
          {v.different && (
            <p className="story-diff">
              <b>{t("story.different")}:</b> {v.different}
            </p>
          )}
        </>
      )}
    </div>
  );
}
