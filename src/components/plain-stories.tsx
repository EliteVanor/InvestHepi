"use client";

/**
 * V_33: the day's stories when no AI wrote about them (the store refuses, or every model failed): the headline,
 * who reported it with a link to each, and today's move of a market the headlines name. It says plainly that
 * nothing here is explained. The data is built in lib/stories/plain.ts.
 */
import { relTime } from "@/lib/i18n/core";
import { safeHttpUrl } from "@/lib/safe-url";
import type { PlainStory } from "@/lib/stories/types";
import type { Digest, Quote } from "@/lib/types";
import { IconNews } from "./Icons";
import { symName } from "./labels";
import { usePrefs } from "./prefs";
import { fmtPct } from "./primitives";

export function PlainStories({ digest, quotes, onTicker }: { digest: Digest; quotes: Quote[]; onTicker: (s: string) => void }) {
  const { t } = usePrefs();
  const titles = new Map(digest.news.map((n) => [n.id, n.title]));
  return (
    <section className="stories" aria-labelledby="stories-h">
      <h2 className="section-label" id="stories-h">
        <IconNews /> {t("story.heading")}
      </h2>
      <p className="story-trust">{t("plain.trust")}</p>
      {(digest.plainStories ?? []).map((s) => (
        <Plain key={s.id} story={s} title={titles.get(s.headId) ?? s.title} quotes={quotes} onTicker={onTicker} />
      ))}
    </section>
  );
}

function Plain({ story, title, quotes, onTicker }: { story: PlainStory; title: string; quotes: Quote[]; onTicker: (s: string) => void }) {
  const { t, lang } = usePrefs();
  const n = story.outlets.length;
  const moves = story.symbols.flatMap((s) => quotes.filter((q) => q.symbol === s && Number.isFinite(q.changePct)).slice(0, 1));
  const main = safeHttpUrl(story.links[0]?.link);
  return (
    <article className="card story plain">
      <div className="story-tags">
        {story.kind === "interesting" && <span className="chip accent">{t("story.interesting")}</span>}
        <span className="chip" title={story.outlets.join(", ")}>
          {n === 1 ? t("story.outlet1") : t("story.outlets", { n })}
        </span>
        <span className="chip">{relTime(story.at, lang)}</span>
      </div>
      <h3 className="story-title">
        {main ? (
          <a href={main} target="_blank" rel="noreferrer">
            {title}
          </a>
        ) : (
          title
        )}
      </h3>
      {moves.length > 0 && (
        <ul className="story-mkts plain-mkts">
          {moves.map((q) => (
            <li className="story-mkt" key={q.symbol}>
              <button className="story-mkt-name" onClick={() => onTicker(q.symbol)}>
                {symName(t, q.symbol)}
              </button>
              <span className={`chip num ${q.changePct >= 0 ? "up" : "down"}`}>{fmtPct(q.changePct)}</span>
              {q.proxy && <span className="via" title={t("strip.via", { etf: q.proxy })}>{t("strip.viaShort", { etf: q.proxy })}</span>}
            </li>
          ))}
        </ul>
      )}
      <ul className="story-sources plain-links">
        {story.links.map((l, i) => {
          const href = safeHttpUrl(l.link);
          // The first outlet's headline is the title above: only its name follows.
          if (i === 0 && href)
            return (
              <li key={l.source}>
                <a className="plain-read" href={href} target="_blank" rel="noreferrer">
                  {t("plain.read", { outlet: l.source })} ›
                </a>
              </li>
            );
          return (
            <li key={l.source}>
              <span className="story-outlet">{l.source}</span>
              {href ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {l.title}
                </a>
              ) : (
                <span>{l.title}</span>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
