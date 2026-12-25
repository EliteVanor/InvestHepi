"use client";

/** The page's frame: background, top bar (phones/tablets), tab bar, footer (the sidebar of wide screens: sidebar.tsx). */
import type { SVGProps } from "react";
import { AccountButton } from "@/components/account";
import { IconFlag, IconGear, IconGlobe, IconNews, IconRefresh, IconSearch, IconSparkles, IconStar, IconTarget } from "@/components/Icons";
import { usePrefs } from "@/components/prefs";
import type { MsgKey } from "@/lib/i18n/core";
import { SECTION_IDS, type SectionId } from "@/lib/types";
import type { RefreshUi } from "./hooks";

/** What the frame's buttons do (page.tsx wires these to sheets and tabs). */
export interface FrameActions {
  section: (s: SectionId) => void;
  search: () => void;
  palette: () => void;
  track: () => void;
  settings: () => void;
  news: () => void;
}

export const sectionName = (s: SectionId) => `sec.${s}` as MsgKey;

/** Unread count chip ("99+" past 99). */
export function Count({ n, className = "badge" }: { n: number; className?: string }) {
  const { t } = usePrefs();
  return n > 0 ? (
    <span className={className}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> {t("story.new")}</span>
    </span>
  ) : null;
}

export function SectionIcon({ s }: { s: SectionId }) {
  const Icon = s === "interests" ? IconStar : s === "world" ? IconGlobe : s === "vn" ? IconVn : IconFlag;
  return <Icon />;
}

function IconVn(p: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m12 8.6 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" />
    </svg>
  );
}

/** Drifting color fields behind everything; the palette follows the section. */
export function Ambient({ section }: { section: SectionId }) {
  return (
    <div className="ambient" data-section={section} aria-hidden="true">
      <div className="ambient-orb a" />
      <div className="ambient-orb b" />
      <div className="ambient-orb c" />
      <div className="ambient-dots" />
      <div className="ambient-grain" />
    </div>
  );
}

/** Phones and tablets. On phones the brand turns into the section name once the large title scrolls away. */
export function TopBar(p: { tab: SectionId; brand: string; badge: (s: SectionId) => number; newCount: number; hasBriefing: boolean; guestChip: boolean; refresh: RefreshUi | null; actions: FrameActions }) {
  const { t } = usePrefs();
  const { tab, badge, actions: a } = p;
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span>{p.brand}</span>
        </div>
        <span className="spacer" />
        <nav className="segmented desktop-only" aria-label={t("ui.sections")}>
          {SECTION_IDS.map((s, i) => (
            <button key={s} aria-pressed={tab === s} onClick={() => a.section(s)} title={`${t(sectionName(s))} (${i + 1})`}>
              {t(sectionName(s))}
              <Count n={badge(s)} />
            </button>
          ))}
        </nav>
        <span className="spacer desktop-only" />
        <button className="icon-btn" aria-label={t("search.title")} title={t("search.title")} onClick={a.search}>
          <IconSearch />
        </button>
        <button className="icon-btn news-jump" title={`${t("news.title")} (N)`} onClick={a.news} disabled={!p.hasBriefing}>
          <IconNews />
          <span className="sr-only">{t("news.title")}</span>
          <Count n={p.newCount} className="refresh-left num" />
        </button>
        <button className="icon-btn desktop-only cmd-btn" aria-label={t("sc.palette")} title={`${t("sc.palette")} (⌘K)`} onClick={a.palette}>
          <span aria-hidden="true">⌘</span>
        </button>
        <button className="icon-btn" aria-label={t("nav.track")} title={`${t("nav.track")} (T)`} onClick={a.track}>
          <IconTarget />
        </button>
        {p.guestChip && <span className="chip" title={t("ro.hint")}>{t("ro.badge")}</span>}
        {p.refresh && (
          <button className="icon-btn refresh-btn" aria-label={`${t("nav.refresh")}: ${p.refresh.title}`} title={p.refresh.title} onClick={p.refresh.run} disabled={p.refresh.disabled}>
            <IconRefresh className={p.refresh.busy ? "spin" : ""} />
            {p.refresh.left != null && <span className="refresh-left num">{p.refresh.left}</span>}
          </button>
        )}
        <AccountButton />
        <button className="icon-btn" aria-label={t("nav.settings")} title={t("nav.settings")} onClick={a.settings}>
          <IconGear />
        </button>
      </div>
    </header>
  );
}

/** Phones: the bottom tab bar. The last tab is Ask AI, or the track record for read-only guests. */
export function TabBar(p: { tab: SectionId; badge: (s: SectionId) => number; readOnly: boolean; sheet: string | undefined; section: (s: SectionId) => void; track: () => void; ask: () => void }) {
  const { t } = usePrefs();
  return (
    <nav className="tabbar" aria-label={t("ui.sections")}>
      {SECTION_IDS.map((s) => (
        <button key={s} aria-current={p.tab === s ? "page" : undefined} onClick={() => p.section(s)}>
          <SectionIcon s={s} />
          <span>{t(sectionName(s))}</span>
          <Count n={p.badge(s)} />
        </button>
      ))}
      {p.readOnly ? (
        <button aria-expanded={p.sheet === "track"} aria-haspopup="dialog" onClick={p.track}>
          <IconTarget />
          <span>{t("nav.track")}</span>
        </button>
      ) : (
        <button aria-expanded={p.sheet === "ask"} aria-haspopup="dialog" onClick={p.ask}>
          <IconSparkles />
          <span>{t("ask.title")}</span>
        </button>
      )}
    </nav>
  );
}

/** `feed`: the shared section on screen, whose stories are also an RSS feed (accounts mode only: a password app publishes nothing, so it has no page for the week either). */
export function Footer({ feed }: { feed?: string | null }) {
  const { t, lang } = usePrefs();
  return (
    <footer className="foot">
      {t("foot.disclaimer")}
      <br />
      <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
        {t("foot.charts")}
      </a>
      {" · "}
      <a href={`/learn?lang=${lang}`} style={{ color: "inherit" }}>
        {t("term.all")}
      </a>
      {" · "}
      <a href={`/start?lang=${lang}`} style={{ color: "inherit" }}>
        {t("new.here")}
      </a>
      {" · "}
      <a href={`/long?lang=${lang}`} style={{ color: "inherit" }}>
        {t("long.title")}
      </a>
      {" · "}
      <a href={`/safe?lang=${lang}`} style={{ color: "inherit" }}>
        {t("safe.link")}
      </a>
      {" · "}
      <a href={`/install?lang=${lang}`} style={{ color: "inherit" }}>
        {t("foot.install")}
      </a>
      {" · "}
      <a href={lang === "vi" ? "/about?lang=vi" : "/about"} style={{ color: "inherit" }}>
        {t("foot.about")}
      </a>
      {" · "}
      <a href="/privacy" style={{ color: "inherit" }}>
        {t("foot.privacy")}
      </a>
      {" · "}
      <a href="/terms" style={{ color: "inherit" }}>
        {t("foot.terms")}
      </a>
      {feed && (
        <>
          {" · "}
          <a href={`/week?lang=${lang}`} style={{ color: "inherit" }}>
            {t("week.link")}
          </a>
          {" · "}
          <a href={`/rss/${feed}?lang=${lang}`} style={{ color: "inherit" }}>
            RSS
          </a>
        </>
      )}
    </footer>
  );
}

/** Placeholder while preferences and the first briefing load. */
export function Skeleton() {
  return (
    // As high as the screen, or the footer stands under it for a moment and then leaves.
    <div aria-busy="true" style={{ minHeight: "100vh" }}>
      <div className="card hero">
        <div className="skeleton" style={{ height: 22, width: 120 }} />
        <div className="skeleton" style={{ height: 34, width: "80%", margin: "16px 0" }} />
        <div className="skeleton" style={{ height: 16, width: "95%", marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 16, width: "88%", marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 16, width: "70%" }} />
      </div>
      <div className="card">
        <div className="calls">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 150 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
