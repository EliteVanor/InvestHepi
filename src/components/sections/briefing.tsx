"use client";

import { glide } from "../overlay";
import { useContext, useState } from "react";
import { relTime } from "@/lib/i18n/core";
import { langInfo } from "@/lib/languages";
import { CALM_INDEX, CALM_STORIES, steadyMove } from "@/lib/reading";
import { isPlain, storyDomId } from "@/lib/stories/view";
import type { Digest, Quote } from "@/lib/types";
import { IconCopy, IconHistory, IconShare, IconSparkles, IconSpeaker, IconStop } from "../Icons";
import { symName } from "../labels";
import { usePrefs } from "../prefs";
import { shareText } from "../share";
import { ListeningCtx } from "../story-tools";
import { numFmt } from "@/lib/intl";


/* -------------------------------------------------------------- Briefing */

export function briefingText(d: Digest, t: ReturnType<typeof usePrefs>["t"]): string {
  const a = d.analysis;
  const { headline, summary } = heroLines(d);
  const lines = [headline, "", ...summary.map((s) => `• ${s}`)];
  if (a.watchNext.length) lines.push("", t("watch.title"), ...a.watchNext.map((w) => `• ${w}`));
  return lines.join("\n");
}

/** Without AI the hero counts what follows (the story titles are right below it). */
function plainHeadline(d: Digest, t: ReturnType<typeof usePrefs>["t"]): string {
  const stories = d.plainStories ?? [];
  return t("plain.headline", { n: stories.length, m: new Set(stories.flatMap((s) => s.outlets)).size });
}

/** v19 digests lead with "The big picture" (its first line as the headline, the rest below); older ones with the briefing headline and summary. */
function heroLines(d: Digest): { big: boolean; headline: string; summary: string[] } {
  const big = d.bigPicture ?? [];
  return big.length ? { big: true, headline: big[0], summary: big.slice(1) } : { big: false, headline: d.analysis.headline, summary: d.analysis.summary };
}

/** What the top card says, on screen and read aloud. */
export function heroOf(d: Digest, t: ReturnType<typeof usePrefs>["t"], calm: boolean) {
  if (!isPlain(d)) return heroLines(d);
  return { big: false, headline: calm ? t("calm.plain", { n: Math.min(CALM_STORIES, d.plainStories!.length) }) : plainHeadline(d, t), summary: [] as string[] };
}

/** Calm says what is ordinary too: the section's index, when this session is inside the size most days have. */
export function steadyText(d: Digest, quotes: Quote[], t: ReturnType<typeof usePrefs>["t"], lang: string): string | null {
  const q = CALM_INDEX[d.section].flatMap((s) => quotes.filter((x) => x.symbol === s)).at(0);
  const s = steadyMove(q);
  if (!q || !s) return null;
  const pct = (n: number) => numFmt(lang, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n / 100);
  const name = `${symName(t, q.symbol)}${q.proxy ? ` (${t("strip.viaShort", { etf: q.proxy })})` : ""}`;
  return t("calm.steady", { name, move: pct(s.move), usual: pct(s.usual), k: s.within, n: s.days });
}

export function Briefing({
  digest, quotes, viewingOld, onBackToLatest, onHistory, onCatchUp, translating, translateFailed, aiFailedAt, paused, rulesView, onToggleRules,
}: {
  digest: Digest; quotes: Quote[]; viewingOld: boolean; onBackToLatest: () => void; onHistory: () => void; onCatchUp: () => void; translating?: boolean; translateFailed?: boolean;
  /** The latest run couldn't use AI (when): the briefing shown is the last AI one. */
  aiFailedAt?: string | null;
  /** The store refused: this is the rule-based copy from live headlines, AI briefings are paused. */
  paused?: boolean;
  /** Showing the rule-based copy instead. */
  rulesView?: boolean;
  onToggleRules?: (on: boolean) => void;
}) {
  const { t, lang, timeAt, reading } = usePrefs();
  const calm = reading === "calm";
  const a = digest.analysis;
  const plain = isPlain(digest);
  const hero = heroOf(digest, t, calm);
  const steady = calm && !viewingOld ? steadyText(digest, quotes, t, lang) : null;
  const [copied, setCopied] = useState(false);
  const listening = useContext(ListeningCtx);
  const speaking = listening?.on === "day";

  const share = async () => {
    if ((await shareText({ title: "InvestHepi", text: briefingText(digest, t) })) !== "copied") return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const langMismatch = digest.provider !== "rules" && digest.language && digest.language !== lang;

  return (
    <section className="card hero" id={storyDomId("hero")} data-place="hero" aria-labelledby="brief-h">
      {aiFailedAt && !viewingOld && onToggleRules && (
        <div className="banner ai-fallback top" role="status">
          <IconInfo16 />
          <span>
            {rulesView
              ? t("ai.rulesBanner")
              : t("ai.failedBanner", { age: relTime(digest.generatedAt, lang), time: timeAt(aiFailedAt) })}
          </span>
          <button onClick={() => onToggleRules(!rulesView)}>{rulesView ? t("ai.backToAi") : t("ai.showRules")}</button>
        </div>
      )}
      {paused && !viewingOld && (
        <div className="banner ai-fallback top" role="status">
          <IconInfo16 />
          <span>{t("ai.pausedBanner")}</span>
        </div>
      )}
      {digest.noMemory && !viewingOld && (
        <div className="banner ai-fallback top" role="status">
          <IconInfo16 />
          <span>{t("ai.noMemoryBanner")}</span>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="chip accent">
          {!plain && <IconSparkles width={13} height={13} />} {t(hero.big ? "story.bigPicture" : "brief.title")}
        </span>
        {!calm && <span className={`chip mood ${a.mood}`}>{t(`mood.${a.mood}`)}</span>}
      </div>
      <h2 id="brief-h" className="hero-headline">{hero.headline}</h2>
      {hero.summary.length > 0 && (
        <ul className="hero-summary">
          {hero.summary.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      )}
      {steady && <p className="steady">{steady}</p>}
      {viewingOld && (
        <div className="banner info">
          <IconHistory />
          <span>{t("brief.viewingOld")}</span>
          <button onClick={onBackToLatest}>{t("brief.backToLatest")}</button>
        </div>
      )}
      {langMismatch && !viewingOld && (
        <div className="banner info">
          <IconInfo16 />
          <span>{translating ? t("brief.translating", { lang: langInfo(lang).native }) : translateFailed ? t("brief.translateFailed") : t("brief.langMismatch", { lang: langInfo(digest.language!).native })}</span>
        </div>
      )}
      <div className="hero-meta">
        <span title={timeAt(digest.generatedAt, { date: true })}>
          {t("brief.updated", { t: relTime(digest.generatedAt, lang) })} · {timeAt(digest.generatedAt)}
        </span>
        <span>{digest.provider === "rules" ? t(plain ? "plain.noAi" : "brief.rules") : providerName(digest.provider)}</span>
        {/* The story count jumps to the headlines list at the end of the page. */}
        {!calm && (
          <button className="meta-link" onClick={() => document.getElementById("headlines")?.scrollIntoView({ behavior: glide(), block: "start" })}>
            {t("brief.stories", { n: digest.news.length })}
          </button>
        )}
        <div className="hero-actions">
          {!calm && (
            <button className="pill-btn catch-btn" onClick={onCatchUp} title="C">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
              {t("catch.button")}
            </button>
          )}
          {listening && (
            <button className={`pill-btn ${speaking ? "active" : ""}`} onClick={() => listening.toggle("day")} aria-pressed={speaking} aria-label={speaking ? t("nav.stop") : t("nav.listen")}>
              {speaking ? <IconStop /> : <IconSpeaker />} <span className="desktop-only">{speaking ? t("nav.stop") : t("nav.listen")}</span>
            </button>
          )}
          <button className="pill-btn" onClick={share} aria-label={copied ? t("nav.copied") : t("nav.share")}>
            {copied ? <IconCopy /> : <IconShare />} <span className="desktop-only">{copied ? t("nav.copied") : t("nav.share")}</span>
          </button>
          <button className="pill-btn" onClick={onHistory} aria-label={t("brief.history")}>
            <IconHistory /> <span className="desktop-only">{t("brief.history")}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

function IconInfo16() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}


export function providerName(id: string): string {
  const p = id.split(":")[0];
  return { claude: "Claude", groq: "Groq", gemini: "Gemini" }[p] ?? p;
}
