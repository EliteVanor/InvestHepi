"use client";

/**
 * V_33: the day's stories when no AI wrote about them (the store refuses, or every model failed): the headline,
 * who reported it with a link to each, and today's move of a market the headlines name. It says plainly that
 * nothing here is explained. The data is built in lib/stories/plain.ts.
 */
import { useEffect, useMemo, useState } from "react";
import { relTime } from "@/lib/i18n/core";
import { isFraud } from "@/lib/guide/fraud";
import { CALM_STORIES } from "@/lib/reading";
import { fillOf, storyDomId } from "@/lib/stories/view";
import { safeHttpUrl } from "@/lib/safe-url";
import type { PlainStory } from "@/lib/stories/types";
import type { TermFile, TermId } from "@/lib/terms/ids";
import type { Digest, Quote } from "@/lib/types";
import { IconNews } from "./Icons";
import { symName } from "./labels";
import { usePrefs } from "./prefs";
import { optionalPart } from "./on-demand";
import { fmtPct } from "@/lib/format";
import { Differ } from "./differ";
import { QuickChip, StockLink } from "./stock-link";
import { CalmEnd, DayLink } from "./stories";
import { StoryTools } from "./story-tools";
import { TermLink, useFinders, useTermSheet, type OpenTerm } from "./terms";

/** No story to ask about here, only words due for another look (V_34). */
const QuickCheck = optionalPart(() => import("./quick-check").then((m) => m.QuickCheck));

export function PlainStories({ digest, quotes, onTicker }: { digest: Digest; quotes: Quote[]; onTicker: (s: string) => void }) {
  const { t, reading } = usePrefs();
  const calm = reading === "calm";
  const all = digest.plainStories ?? [];
  const list = calm ? all.slice(0, CALM_STORIES) : all;
  const [openTerm, termSheet] = useTermSheet();
  const titles = new Map(digest.news.map((n) => [n.id, n.title]));
  return (
    <section className="stories" aria-labelledby="stories-h">
      <h2 className="section-label" id="stories-h">
        <IconNews /> {t("story.heading")}
      </h2>
      <p className="story-trust">{t("plain.trust")}</p>
      {list.map((s) => (
        <Plain key={s.id} story={s} title={titles.get(s.headId) ?? s.title} digest={digest} quotes={quotes} onTicker={onTicker} written={digest.section === "vn" ? "vi" : "en"} onTerm={openTerm} />
      ))}
      {calm ? (
        <CalmEnd more={all.length - list.length} />
      ) : (
        <>
          <QuickCheck seed={digest.generatedAt} />
          <DayLink section={digest.section} />
        </>
      )}
      {termSheet}
    </section>
  );
}

/** V_54: below the AI cards when there are few. Each one says that AI did not write it. */
export function PlainFill({ digest, quotes, onTicker }: { digest: Digest; quotes: Quote[]; onTicker: (s: string) => void }) {
  const { t, reading } = usePrefs();
  const [openTerm, termSheet] = useTermSheet();
  const list = fillOf(digest, reading === "calm");
  if (!list.length) return null;
  const titles = new Map(digest.news.map((n) => [n.id, n.title]));
  return (
    <>
      <p className="story-trust">{t("plain.trust")}</p>
      {list.map((s) => (
        <Plain key={s.id} story={s} title={titles.get(s.headId) ?? s.title} digest={digest} quotes={quotes} onTicker={onTicker} written={digest.section === "vn" ? "vi" : "en"} onTerm={openTerm} noAi />
      ))}
      {termSheet}
    </>
  );
}

function Plain({ story, title, digest, quotes, onTicker, written, onTerm, noAi }: { noAi?: boolean; story: PlainStory; title: string; digest: Digest; quotes: Quote[]; onTicker: (s: string) => void; written: string; onTerm: OpenTerm }) {
  const { t, lang } = usePrefs();
  const words = useWords([title, ...story.links.map((l) => l.title)].join("\n"), [lang, written], lang);
  const n = story.outlets.length;
  const moves = story.symbols.flatMap((s) => quotes.filter((q) => q.symbol === s && Number.isFinite(q.changePct)).slice(0, 1));
  const main = safeHttpUrl(story.links[0]?.link);
  return (
    <article className="card story plain" id={storyDomId(story.id)} data-place={story.id} tabIndex={-1}>
      <div className="story-tags">
        {noAi && <span className="chip">{t("plain.noAi")}</span>}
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
              <StockLink className="story-mkt-name" symbol={q.symbol} onQuick={onTicker}>
                {symName(t, q.symbol)}
              </StockLink>
              <QuickChip symbol={q.symbol} name={symName(t, q.symbol)} onQuick={onTicker} className={`chip num ${q.changePct >= 0 ? "up" : "down"}`}>
                {fmtPct(q.changePct)}
              </QuickChip>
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
      <Differ said={story.differ} />
      {isFraud(title, story.links[0]?.title) && (
        <a className="scam-link" href={`/safe?lang=${lang}`}>
          {t("safe.link")} ›
        </a>
      )}
      {words.length > 0 && (
        <div className="story-concepts plain-terms" role="group" aria-label={t("term.inText")}>
          {words.map((w) => (
            <TermLink key={w.id} id={w.id} className="concept-chip" onTerm={onTerm}>
              {w.name}
            </TermLink>
          ))}
        </div>
      )}
      <div className="story-foot">
        <StoryTools id={story.id} digest={digest} title={title} />
      </div>
    </article>
  );
}

/** Up to 3 glossary words in the headlines, named in the reader's language (the headlines are links, so no word in them can be one). */
function useWords(text: string, langs: string[], lang: string): { id: TermId; name: string }[] {
  const f = useFinders(langs);
  const [names, setNames] = useState<TermFile["terms"] | null>(null);
  useEffect(() => {
    if (!f) return;
    let live = true;
    void import("@/lib/terms/load").then((l) => l.loadTerms(lang)).then((x) => live && setNames(x.terms), () => {});
    return () => void (live = false);
  }, [f, lang]);
  return useMemo(() => {
    if (!f || !names) return [];
    const seen = new Set<TermId>();
    for (const x of f.finders) f.mark(text, x, seen, 3);
    return [...seen].map((id) => ({ id, name: names[id].name }));
  }, [f, names, text]);
}
