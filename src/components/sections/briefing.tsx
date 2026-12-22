"use client";

import { useEffect, useRef, useState } from "react";
import { relTime } from "@/lib/i18n/core";
import { speak as speakText } from "@/lib/speak";
import { langInfo } from "@/lib/languages";
import { CALM_INDEX, CALM_STORIES, steadyMove } from "@/lib/reading";
import { isPlain } from "@/lib/stories/view";
import type { Digest, Quote } from "@/lib/types";
import { IconCopy, IconHistory, IconShare, IconSparkles, IconSpeaker, IconStop } from "../Icons";
import { symName } from "../labels";
import { usePrefs } from "../prefs";
import { shareText } from "../share";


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
  const hero = plain ? { big: false, headline: calm ? t("calm.plain", { n: Math.min(CALM_STORIES, digest.plainStories?.length ?? 0) }) : plainHeadline(digest, t), summary: [] } : heroLines(digest);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  const hush = useRef<(() => void) | null>(null);

  useEffect(() => () => hush.current?.(), [digest]);

  const speak = () => {
    if (!canSpeak) return;
    if (speaking) {
      hush.current?.();
      setSpeaking(false);
      return;
    }
    // Speak in the language the briefing was written in, not the UI language.
    hush.current = speakText(briefingText(digest, t), digest.language ?? "en", () => setSpeaking(false));
    setSpeaking(true);
  };

  const share = async () => {
    if ((await shareText({ title: "InvestHepi", text: briefingText(digest, t) })) !== "copied") return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  // Keyboard shortcut "L" dispatches this event.
  const speakRef = useRef(speak);
  speakRef.current = speak;
  useEffect(() => {
    const on = () => speakRef.current();
    window.addEventListener("ih-listen", on);
    return () => window.removeEventListener("ih-listen", on);
  }, []);

  const langMismatch = digest.provider !== "rules" && digest.language && digest.language !== lang;

  return (
    <section className="card hero" data-place="hero" aria-labelledby="brief-h">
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
      {calm && !viewingOld && <SteadyLine digest={digest} quotes={quotes} />}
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
          <button className="meta-link" onClick={() => document.getElementById("headlines")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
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
          {canSpeak && (
            <button className={`pill-btn ${speaking ? "active" : ""}`} onClick={speak} aria-pressed={speaking} aria-label={speaking ? t("nav.stop") : t("nav.listen")}>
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

/** Calm says what is ordinary too: the section's index, when this session is inside the size most days have. */
function SteadyLine({ digest, quotes }: { digest: Digest; quotes: Quote[] }) {
  const { t, lang } = usePrefs();
  const q = CALM_INDEX[digest.section].flatMap((s) => quotes.filter((x) => x.symbol === s)).at(0);
  const s = steadyMove(q);
  if (!q || !s) return null;
  const pct = (n: number, digits: number) => new Intl.NumberFormat(lang, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n / 100);
  const name = `${symName(t, q.symbol)}${q.proxy ? ` (${t("strip.viaShort", { etf: q.proxy })})` : ""}`;
  return <p className="steady">{t("calm.steady", { name, move: pct(s.move, 1), usual: pct(s.usual, 1), k: s.within, n: s.days })}</p>;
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
