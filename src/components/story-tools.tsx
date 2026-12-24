"use client";

/** V_37: the small buttons under a story: listen to it, keep it on this device, and (V_45) explain it to somebody else. */
import { createContext, useContext, useState } from "react";
import { toSaved } from "@/lib/saved-stories";
import { followOf, keyOf } from "@/lib/follows";
import type { Digest } from "@/lib/types";
import { linkSection } from "@/lib/stories/link";
import { IconBookmark, IconCheck, IconPlus, IconShare, IconSpeaker, IconStop } from "./Icons";
import { onDemand } from "./on-demand";
import { usePrefs } from "./prefs";
import { useFollows } from "./follows";
import { useSavedStories } from "./saved";
import { shareText } from "./share";
import { useToast } from "./toast";

/** What the player on the page is reading, and how to start or stop it (page.tsx). Null: this browser cannot speak. */
export interface Listening {
  /** "day", a story's id, or null when nothing of this section is being read. */
  on: string | null;
  toggle: (what: string) => void;
}
export const ListeningCtx = createContext<Listening | null>(null);

const TellSheet = onDemand(() => import("./sheets/tell").then((m) => m.TellSheet));

export function StoryTools({ id, digest, title, text }: { id: string; digest: Digest; title: string; text?: string }) {
  const { t } = usePrefs();
  const listening = useContext(ListeningCtx);
  const { saved, add, remove } = useSavedStories();
  const toast = useToast();
  const kept = saved.some((s) => s.id === id);
  const reading = listening?.on === id;
  const save = () => {
    if (kept) return void remove(id);
    const s = toSaved(digest, id, new Date());
    if (!s) return;
    if (add(s)) toast(t("save.done"));
    else toast(t("save.failed"), "error");
  };
  const section = linkSection(digest.section);
  const { follows, add: addFollow, remove: stopFollow } = useFollows();
  const following = followOf(follows, digest.section, digest.stories?.find((c) => c.id === id) ?? { id });
  const follow = async () => {
    if (following) return void stopFollow(keyOf(following));
    const f = await import("@/lib/stories/follow-match").then((m) => m.followFrom(digest, id)).catch(() => null);
    if (f && addFollow(f)) toast(t("follow.done"));
    else toast(t("save.failed"), "error");
  };
  const [telling, setTelling] = useState(false);
  // A card of My Interests exists for its reader alone: its words go out with the site's address.
  const share = async () => {
    if (section) return setTelling(true);
    if ((await shareText({ title, text: [title, text].filter(Boolean).join("\n\n"), url: window.location.origin })) === "copied") toast(t("nav.copied"));
  };
  const say = t(reading ? "nav.stop" : "play.story");
  return (
    <div className="story-tools">
      {listening && (
        <button className="icon-btn" onClick={() => listening.toggle(id)} aria-label={say} title={say}>
          {reading ? <IconStop /> : <IconSpeaker />}
        </button>
      )}
      {section && (
        <button className="icon-btn" onClick={follow} aria-pressed={!!following} aria-label={t("follow.add")} title={t(following ? "follow.stop" : "follow.add")}>
          {following ? <IconCheck /> : <IconPlus />}
        </button>
      )}
      <button className="icon-btn" onClick={save} aria-pressed={kept} aria-label={t("save.card")} title={t(kept ? "save.drop" : "save.card")}>
        <IconBookmark filled={kept} />
      </button>
      <button className="icon-btn" onClick={share} aria-label={t("story.share")} title={t("story.share")} aria-haspopup={section ? "dialog" : undefined}>
        <IconShare />
      </button>
      {telling && section && <TellSheet section={section} id={id} title={title} onClose={() => setTelling(false)} />}
    </div>
  );
}
