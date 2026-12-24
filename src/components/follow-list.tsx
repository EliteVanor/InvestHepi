"use client";

/** What is new in the stories a reader follows: from the kept steps, or, while nothing is kept, from the stories on this page. */
import { useEffect, useMemo, useState } from "react";
import { FOLLOW_MAX, keyOf, type Follow, type FollowNews } from "@/lib/follows";
import { looked, onScreen } from "@/lib/stories/follow-match";
import { appStoryPath } from "@/lib/stories/link";
import type { Digest } from "@/lib/types";
import { IconX } from "./Icons";
import { useAccount } from "./account";
import { FOLLOWS_OPEN } from "./follow-block";
import { useFollows } from "./follows";
import { usePrefs } from "./prefs";
import { focusStory } from "./story-links";

interface Row {
  f: Follow;
  key: string;
  /** Something the reader has not seen. */
  news: { at: string; title: string; lang: string; line?: string } | null;
  href: string;
  /** Its card on this page. */
  here: string | null;
  known: boolean;
}

export function FollowList({ digest }: { digest: Digest }) {
  const { t, lang, api, timeAt } = usePrefs();
  const pages = useAccount().mode === "multi";
  const { follows, remove, seen } = useFollows();
  const [got, setGot] = useState<{ list: FollowNews[]; down?: boolean } | null>(null);
  const [all, setAll] = useState(false);
  const ids = follows.map(keyOf).sort().join(",");
  useEffect(() => {
    if (!ids) return;
    let live = true;
    api<{ list: FollowNews[]; down?: boolean }>(`/api/follows?ids=${encodeURIComponent(ids)}&lang=${lang}`).then(
      (x) => live && setGot(x),
      () => live && setGot({ list: [], down: true }),
    );
    return () => void (live = false);
    // A new briefing can carry a new step.
  }, [api, ids, lang, digest.generatedAt]);

  const rows = useMemo(() => {
    const list = follows.map((f): Row => {
      const key = keyOf(f);
      const step = got?.list.find((x) => x.key === key)?.steps.at(-1);
      const shown = onScreen(digest, f);
      const newer = step && step.at > f.seen ? step : null;
      // The page's own story is asked only where no step is kept: its time moves with every new report.
      const near = !step && got && shown && shown.at > f.seen ? shown : null;
      return {
        f,
        key,
        news: newer ? { at: newer.at, title: newer.title, lang: newer.lang, line: newer.line } : near ? { at: near.at, title: near.title, lang } : null,
        href: step ? (pages ? step.href : appStoryPath(f.section, step.id)) : `/?s=${f.section}`,
        here: shown?.id ?? null,
        known: looked(got, key, !!shown),
      };
    });
    return [...list.filter((r) => r.news), ...list.filter((r) => !r.news)];
  }, [follows, got, digest, pages, lang]);

  const read = (r: Row) => r.news && seen(r.key, r.news.at, r.news.title);
  const when = (at: string) => timeAt(at, { day: true });
  return (
    <>
      <ul className="follow-list">
        {rows.slice(0, all ? undefined : FOLLOWS_OPEN).map((r) => {
          const title = r.news?.title ?? r.f.title;
          return (
            <li key={r.key}>
              <div>
                <a
                  href={r.href}
                  lang={r.news?.lang ?? r.f.lang}
                  onClick={(e) => {
                    if (r.here && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                      e.preventDefault();
                      focusStory(r.here);
                    }
                    read(r);
                  }}
                >
                  {title}
                </a>
                <p>
                  {!r.known ? (
                    "\u00a0"
                  ) : r.news ? (
                    <>
                      <span className="chip mark updated">{t("follow.new", { time: when(r.news.at) })}</span> {r.news.line && <span lang={r.news.lang}>{r.news.line}</span>}
                    </>
                  ) : (
                    t("follow.none", { time: when(r.f.seen) })
                  )}
                </p>
              </div>
              <button className="icon-btn" onClick={() => remove(r.key)} aria-label={`${t("follow.stop")}: ${title}`} title={t("follow.stop")}>
                <IconX />
              </button>
            </li>
          );
        })}
      </ul>
      {rows.length > FOLLOWS_OPEN && (
        <button className="story-toggle" aria-expanded={all} onClick={() => setAll((x) => !x)}>
          {all ? t("story.less") : t("follow.all", { n: rows.length })}
        </button>
      )}
      {got?.down && <p className="story-trust">{t("follow.down")}</p>}
      {rows.length >= FOLLOW_MAX && <p className="story-trust">{t("follow.max", { n: FOLLOW_MAX })}</p>}
    </>
  );
}
