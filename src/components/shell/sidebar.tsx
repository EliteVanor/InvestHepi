"use client";

/** The sidebar of wide screens, in its own file: phones never need it (V_46). */
import { AccountButton } from "@/components/account";
import { IconGear, IconNews, IconRefresh, IconSearch, IconSidebar, IconTarget } from "@/components/Icons";
import { usePrefs } from "@/components/prefs";
import { relTime } from "@/lib/i18n/core";
import { newsLang } from "@/lib/news-lang";
import { safeHttpUrl } from "@/lib/safe-url";
import { SECTION_IDS, type NewsItem, type SectionId } from "@/lib/types";
import { Count, SectionIcon, sectionName, type FrameActions } from "./chrome";
import type { RefreshUi } from "./hooks";

/** Wide screens: sections, the top headlines and actions; folds to an icon rail. */
export function Sidebar(p: { tab: SectionId; rail: boolean; toggleRail: () => void; badge: (s: SectionId) => number; newIds: Set<string>; news: NewsItem[] | null; guestChip: boolean; refresh: RefreshUi | null; actions: FrameActions }) {
  const { t, lang } = usePrefs();
  const { tab, rail, badge, newIds, news, actions: a } = p;
  const toggleLabel = rail ? t("ui.expand") : t("ui.collapse");
  return (
    <aside className={`sidebar${rail ? " rail" : ""}`} aria-label={t("ui.sections")}>
      {/* The fold button sits top-left in both states, so it never moves under the pointer. */}
      <div className="side-top">
        <button className="icon-btn side-toggle" onClick={p.toggleRail} aria-label={toggleLabel} title={`${toggleLabel} ([)`} aria-expanded={!rail}>
          <IconSidebar />
        </button>
        <div className="brand" aria-hidden={rail}>
          <span className="brand-mark" aria-hidden="true" />
          <span className="side-label">InvestHepi</span>
        </div>
      </div>
      <nav className="side-nav" aria-label={t("ui.sections")}>
        {SECTION_IDS.map((s, i) => (
          <button key={s} aria-current={tab === s ? "page" : undefined} onClick={() => a.section(s)} title={`${t(sectionName(s))} (${i + 1})`}>
            <SectionIcon s={s} />
            <span className="side-label">{t(sectionName(s))}</span>
            <Count n={badge(s)} />
          </button>
        ))}
        {/* The headlines list is at the end of the page: jump straight to it. */}
        <button className="side-news-btn" onClick={a.news} title={`${t("news.title")} (N)`} disabled={!news}>
          <IconNews />
          <span className="side-label">{t("news.title")}</span>
          <Count n={newIds.size} />
        </button>
      </nav>
      {!rail && news && news.length > 0 && (
        <div className="side-headlines" role="group" aria-label={t("side.top")}>
          <div className="side-caption">{t("side.top")}</div>
          {news.slice(0, 5).map((n) => (
            <a key={n.id} href={safeHttpUrl(n.link) || undefined} target="_blank" rel="noreferrer" title={n.titleOrig ?? n.title} className={newIds.has(n.id) ? "is-new" : undefined}>
              <span className="side-hl-title" lang={newsLang(n)}>{n.title}</span>
              <small>
                {n.source} · {relTime(n.publishedAt, lang)}
              </small>
            </a>
          ))}
          <button className="side-more" onClick={a.news}>
            {t("side.allNews", { n: news.length })}
          </button>
        </div>
      )}
      <div className="side-actions">
        <button onClick={a.search} title={t("search.title")}>
          <IconSearch />
          <span className="side-label">{t("search.title")}</span>
        </button>
        <button onClick={a.palette} title={`${t("sc.palette")} (⌘K)`}>
          <span className="side-kbd" aria-hidden="true">⌘</span>
          <span className="side-label">{t("sc.palette")}</span>
          <kbd className="side-label">⌘K</kbd>
        </button>
        <button onClick={a.track} title={`${t("nav.track")} (T)`}>
          <IconTarget />
          <span className="side-label">{t("nav.track")}</span>
          <kbd className="side-label">T</kbd>
        </button>
        {p.refresh && (
          <button className="refresh-btn" onClick={p.refresh.run} disabled={p.refresh.disabled} title={p.refresh.title}>
            <IconRefresh className={p.refresh.busy ? "spin" : ""} />
            <span className="side-label">{t("nav.refresh")}</span>
            {p.refresh.left != null && <span className="badge">{p.refresh.left}</span>}
          </button>
        )}
      </div>
      <span className="spacer" />
      <div className="side-foot">
        {p.guestChip && !rail && <span className="chip" title={t("ro.hint")}>{t("ro.badge")}</span>}
        <AccountButton />
        <button className="icon-btn" aria-label={t("nav.settings")} title={t("nav.settings")} onClick={a.settings}>
          <IconGear />
        </button>
      </div>
    </aside>
  );
}
