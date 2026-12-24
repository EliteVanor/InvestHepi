"use client";

/**
 * V_47: "Stories you follow", above the day's list and only for a reader who follows one. The titles are on this device, so the block
 * has its height at once; what is new in them comes with its own file (follow-list.tsx).
 */
import type { Digest } from "@/lib/types";
import { keyOf } from "@/lib/follows";
import { useFollows } from "./follows";
import { optionalPart } from "./on-demand";
import { usePrefs } from "./prefs";

export const FOLLOWS_OPEN = 3;

function Waiting() {
  const { follows } = useFollows();
  return (
    <ul className="follow-list">
      {follows.slice(0, FOLLOWS_OPEN).map((f) => (
        <li key={keyOf(f)}>
          <div>
            <b lang={f.lang}>{f.title}</b>
            <p>{"\u00a0"}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
const List = optionalPart(() => import("./follow-list").then((m) => m.FollowList), () => <Waiting />);

export function FollowBlock({ digest }: { digest: Digest }) {
  const { t } = usePrefs();
  const { follows } = useFollows();
  if (!follows.length) return null;
  return (
    <section className="card follows" aria-labelledby="follows-h">
      <h2 className="section-label" id="follows-h">
        {t("follow.heading")}
      </h2>
      <List digest={digest} />
    </section>
  );
}
