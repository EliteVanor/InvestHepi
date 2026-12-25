"use client";

/**
 * Everything under the stories (V_46): the markets, the predictions, what comes next and the headlines. A file of its own,
 * because on a slow phone it stood between the reader and the first story, and nobody sees it before they scroll.
 * Calm shows none of the market blocks, so nothing here polls then.
 */
import { useMemo, type RefObject } from "react";
import { useAccount } from "./account";
import { SignInCard } from "./account-gate";
import { MoodGaugeCard, ScenariosCard, SectorHeatmap, useSectorQuotes } from "./cards";
import { optionalPart } from "./on-demand";
import { PredictionsCard, type StoryLinks } from "./predictions";
import { usePrefs } from "./prefs";
import { Events } from "./sections/events";
import { Headlines } from "./sections/headlines";
import { Movers } from "./sections/movers";
import { MarketStrip, type StripRow } from "./sections/strip";
import { UpNext, WatchNext } from "./sections/upnext";
import { chartSymbols } from "./shell/strip";
import { CalmEnd } from "./stories";
import { focusStory } from "./story-links";
import { liveMood } from "@/lib/heatmap-view";
import { callsOf, type PredictionSet } from "@/lib/predictions-view";
import { CALM_STORIES } from "@/lib/reading";
import { relatedStories } from "@/lib/stories/related";
import { layoutOf } from "@/lib/stories/view";
import type { CalendarEvent, Digest, Holding, Interest, NewsItem, Quote, SectionId } from "@/lib/types";

/** My Interests only: the chart, the watchlist and the portfolio come when that tab shows them. */
const ChartCard = optionalPart(() => import("./chart-card").then((m) => m.ChartCard), () => <div className="card chart-wait" aria-hidden="true" />);
const Watchlist = optionalPart(() => import("./portfolio").then((m) => m.Watchlist), () => <div className="card chart-wait" aria-hidden="true" />);
const PortfolioCard = optionalPart(() => import("./portfolio").then((m) => m.PortfolioCard));
const LongOffer = optionalPart(() => import("./long-offer").then((m) => m.LongOffer));

const marketTz = (tab: SectionId) => (tab === "vn" ? "Asia/Ho_Chi_Minh" : "America/New_York");

export interface BelowProps {
  digest: Digest;
  section: SectionId;
  /** A briefing from History: no predictions of today. */
  past: boolean;
  /** Stories come first; briefings from before the story cards keep the older layout. */
  newsFirst: boolean;
  isMobile: boolean;
  readOnly: boolean;
  strip: { groups: StripRow[]; macro: Quote[] };
  quotes: Quote[];
  sets: PredictionSet[] | null | undefined;
  translatingCalls: boolean;
  /** An index that fell by 2% or more. */
  fell: Quote | null;
  calendar: { events: CalendarEvent[]; notes: string[] };
  interests: Interest[];
  holdings: Holding[];
  items: NewsItem[];
  newIds: Set<string>;
  searchRef: RefObject<HTMLInputElement | null>;
  onTicker: (symbol: string) => void;
  onTrack: () => void;
  onHoldings: () => void;
  onExplain?: (title: string) => void;
  onMarkRead: () => void;
}

export function Below(p: BelowProps) {
  const { digest, section, newsFirst, isMobile, readOnly, quotes, onTicker } = p;
  const { t, reading } = usePrefs();
  const account = useAccount();
  const calm = reading === "calm";
  const isHome = section === "interests";
  // US sectors: the heatmap and, on tabs whose gauge breadth is US sectors, the gauge's live breadth.
  const usSectors = section === "us" || isHome;
  const sectorLive = useSectorQuotes(usSectors && !calm);
  const gauge = useMemo(() => (usSectors ? liveMood(digest.gauge, sectorLive) : digest.gauge), [usSectors, digest, sectorLive]);
  const storyLinks = useMemo<StoryLinks | undefined>(() => (layoutOf(digest) === "stories" ? { related: (tk) => relatedStories(tk, digest.stories, digest.news), open: focusStory } : undefined), [digest]);
  const charts = useMemo(() => chartSymbols(p.interests), [p.interests]);
  const watched = useMemo(() => [...new Set([...p.interests.flatMap((i) => i.tickers), ...p.holdings.map((h) => h.symbol)])], [p.interests, p.holdings]);
  // Side cards: in the right rail on larger screens, inline (between the briefing parts) on phones.
  const marketCards = !calm && (
    <>
      <MoodGaugeCard gauge={gauge} />
      {isHome && !readOnly && <PortfolioCard holdings={p.holdings} onEdit={p.onHoldings} onOpen={onTicker} />}
      {isHome && readOnly && account.mode === "multi" && <SignInCard />}
      <Movers movers={digest.analysis.movers} quotes={quotes} onTicker={onTicker} />
      {usSectors && <SectorHeatmap sectors={digest.sectors} live={sectorLive} onOpen={onTicker} />}
    </>
  );
  const aheadCards = (
    <>
      <UpNext events={p.calendar.events} notes={p.calendar.notes} timeZone={marketTz(section)} section={section} />
      <WatchNext items={digest.analysis.watchNext} />
    </>
  );
  const fell = p.fell && <LongOffer quote={p.fell} />;

  if (calm)
    return (
      <>
        {fell}
        {/* Older briefings have no story cards: their first events, then the same end. */}
        {!newsFirst && (
          <>
            <Events events={digest.analysis.events.slice(0, CALM_STORIES)} news={digest.news} />
            <CalmEnd more={0} />
          </>
        )}
      </>
    );
  return (
    <>
      {newsFirst && (
        <section className="markets" aria-labelledby="markets-h">
          <h2 className="section-label" id="markets-h">
            {t("story.marketsTitle")}
          </h2>
          <MarketStrip groups={p.strip.groups} macro={p.strip.macro} onOpen={onTicker} />
          <div className="market-cards">{marketCards}</div>
        </section>
      )}
      {fell}
      {!p.past && <PredictionsCard sets={p.sets} section={section} onTicker={onTicker} onTrack={p.onTrack} translating={p.translatingCalls} foldable={newsFirst && isMobile && reading !== "full"} stories={storyLinks} />}
      <ScenariosCard scenarios={digest.analysis.scenarios} />
      {isHome && <ChartCard symbols={charts} quotes={quotes} onOpen={onTicker} />}
      {isHome && <Watchlist symbols={watched} quotes={quotes} technicals={digest.technicals} outlook={callsOf(p.sets ?? [])} onOpen={onTicker} />}
      <div className="grid">
        <div>
          {isMobile && !newsFirst && marketCards}
          {!newsFirst && <Events events={digest.analysis.events} news={digest.news} />}
          {isMobile && aheadCards}
          <Headlines
            onTicker={onTicker}
            digest={digest}
            items={p.items}
            interests={p.interests}
            newIds={p.newIds}
            searchRef={p.searchRef}
            onExplain={p.onExplain}
            onMarkRead={p.onMarkRead}
          />
        </div>
        {!isMobile && (
          <aside className="rail">
            {!newsFirst && marketCards}
            {aheadCards}
          </aside>
        )}
      </div>
    </>
  );
}
