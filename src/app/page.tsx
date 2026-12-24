"use client";

/**
 * The single page. State lives in hooks (components/shell/hooks.ts; the per-section briefing, headlines
 * and predictions in components/shell/section-data.ts), the frame (top bar, sidebar,
 * tab bar) in components/shell/chrome.tsx; this file loads data, wires actions, and lays out the
 * section's content.
 */
import { glide } from "@/components/overlay";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AccountCtx, InterestsGate, SignInCard, SignInSheet, type Account } from "@/components/account";
import { MoodGaugeCard, ScenariosCard, SectorHeatmap, useSectorQuotes } from "@/components/cards";
import { liveMood } from "@/lib/heatmap-view";
import { SinceLastVisit } from "@/components/since";
import { IconAlert, IconPanelRight, IconSearch, IconSparkles } from "@/components/Icons";
import { useLiveQuotes, withLive } from "@/components/live";
import type { AskAbout, AskRequest } from "@/components/ask";
import type { PaletteActions } from "@/components/palette";
import { onDemand, optionalPart } from "@/components/on-demand";
import { lsGet } from "@/components/ls";
import { PrefsProvider, usePrefs, startLang } from "@/components/prefs";
import { isStringOrNull } from "@/lib/ls-shape";
import { FollowButton, useFollow } from "@/components/search";
import { Briefing, heroOf, steadyText } from "@/components/sections/briefing";
import { Events } from "@/components/sections/events";
import { Headlines } from "@/components/sections/headlines";
import { Movers } from "@/components/sections/movers";
import { MarketStrip, StatusPill } from "@/components/sections/strip";
import { UpNext, WatchNext } from "@/components/sections/upnext";
import { bigFall } from "@/lib/long/big-fall";
import { PredictionsCard, type StoryLinks } from "@/components/predictions";
import { PlainStories } from "@/components/plain-stories";
import { NewHere } from "@/components/new-here";
import { ReadingFoot, ReadingLine } from "@/components/reading-picker";
import { CalmEnd, StoryList } from "@/components/stories";
import { focusStory, showPart, stepStory } from "@/components/story-links";
import { ListeningCtx, type Listening } from "@/components/story-tools";
import { callsOf } from "@/lib/predictions-view";
import { isPlain, layoutOf, relatedStories, providerNoteFor } from "@/lib/stories/view";
import { storyQuestions } from "@/lib/stories/questions";
import type { StoryCard } from "@/lib/stories/types";
import { SetupChecklist } from "@/components/setup";
import type { Tab as SettingsTab } from "@/components/sheets/settings";
import { Ambient, Footer, Sidebar, Skeleton, TabBar, TopBar, sectionName, type FrameActions } from "@/components/shell/chrome";
import { landingTab, refreshState, useNewHeadlines, useSavedTab, useShortcuts, useStoryLink, useTitleHidden, useViewport, useWideLayout, type RefreshUi } from "@/components/shell/hooks";
import { newsFor, useSectionData } from "@/components/shell/section-data";
import { chartSymbols as chartSymbolsFor, planSymbols, stripPlan, stripRows as buildStripRows } from "@/components/shell/strip";
import { ToastProvider, useToast } from "@/components/toast";
import { restOfEnglish } from "@/lib/i18n/load";
import { isLang, langInfo } from "@/lib/languages";
import { linkSection } from "@/lib/stories/link";
import { startOffline } from "@/lib/offline";
import { isHomeChoice } from "@/lib/home-id";
import { CALM_INDEX, CALM_STORIES, READING_KEY, isReading } from "@/lib/reading";
import type { DayWords, PlaySource } from "@/lib/play-queue";
import { wakeVoice } from "@/lib/speak";
import { deviceZone } from "@/lib/zones";
import { SubscribeButton } from "@/components/subscribe";
import { symLabel } from "@/lib/symbols";
import { SECTION_IDS, type CalendarEvent, type Digest, type Holding, type Interest, type SectionId, type Settings } from "@/lib/types";

/* Everything that opens on demand (sheets, the command palette, Ask AI) loads when first needed, not with the
   first screen. Nothing renders until its code arrives (browser-only, so no server render). */
const SettingsSheet = onDemand(() => import("@/components/sheets/settings").then((m) => m.SettingsSheet));
const TickerSheet = onDemand(() => import("@/components/sheets/ticker").then((m) => m.TickerSheet));
const HistorySheet = onDemand(() => import("@/components/sheets/history").then((m) => m.HistorySheet));
const PasswordSheet = onDemand(() => import("@/components/sheets/password").then((m) => m.PasswordSheet));
const TrackSheet = onDemand(() => import("@/components/track").then((m) => m.TrackSheet));
const CommandPalette = onDemand(() => import("@/components/palette").then((m) => m.CommandPalette));
const AskPanel = onDemand(() => import("@/components/ask").then((m) => m.AskPanel));
const CatchUp = onDemand(() => import("@/components/catchup").then((m) => m.CatchUp));
const StockSearchSheet = onDemand(() => import("@/components/sheets/search").then((m) => m.StockSearchSheet));
const loadSaved = () => import("@/components/sheets/saved").then((m) => m.SavedSheet);
const loadPlayer = () => Promise.all([import("@/components/player"), import("@/components/player-box")]).then(([m]) => m.Player);
const SavedSheet = onDemand(loadSaved);
const Player = onDemand(loadPlayer);
const AskSheet = onDemand(() => import("@/components/ask").then((m) => m.AskSheet));
/** "Today in Vietnam" and "Today in the US" (V_35), under those briefings. */
const DayCard = optionalPart(() => import("@/components/day-card").then((m) => m.DayCard), () => <div className="card day-card day-wait" aria-hidden="true" />);
/** The reader's own market, first on World (V_38). */
const loadHome = () => import("@/components/home-block").then((m) => m.HomeBlock);
// Asked for before the page has read its settings: on a slow phone it came two seconds after everything else.
if (typeof window !== "undefined" && landingTab(startLang()).tab === "world") loadHome().catch(() => {});
const HomeBlock = optionalPart(loadHome, () => <div className="card day-card home-wait" aria-hidden="true" />);
/** My Interests only, below the stories: the chart, the watchlist and the portfolio come when that tab shows them. */
const ChartCard = optionalPart(() => import("@/components/chart-card").then((m) => m.ChartCard), () => <div className="card chart-wait" aria-hidden="true" />);
const Watchlist = optionalPart(() => import("@/components/portfolio").then((m) => m.Watchlist), () => <div className="card chart-wait" aria-hidden="true" />);
const LongOffer = optionalPart(() => import("@/components/long-offer").then((m) => m.LongOffer));
const PortfolioCard = optionalPart(() => import("@/components/portfolio").then((m) => m.PortfolioCard));

export default function Page() {
  return (
    <PrefsProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </PrefsProvider>
  );
}

/** V_43: moves the focus as well as the page. The address keeps its own mark (a story, a tab). */
function skipTo(e: MouseEvent, id: string) {
  e.preventDefault();
  const el = document.getElementById(id);
  if (!el) return;
  if (!el.hasAttribute("tabindex")) el.tabIndex = -1;
  el.focus();
  el.scrollIntoView({ block: "start", behavior: "instant" });
}

/** At most one sheet (overlay) is open at a time. */
type Sheet =
  | null
  | { kind: "settings"; tab?: SettingsTab; symbol?: string }
  | { kind: "track" }
  | { kind: "ticker"; symbol: string; back?: "search" }
  | { kind: "search" }
  | { kind: "history" }
  | { kind: "saved" }
  | { kind: "ask"; q?: string; story?: AskAbout; draft?: boolean }
  | { kind: "catchup" }
  | { kind: "palette" };

const marketTz = (tab: SectionId) => (tab === "vn" ? "Asia/Ho_Chi_Minh" : "America/New_York");

function App() {
  const { ready, t, lang, setLang, reading, setReading, home, setHome, api, timeAt, needPassword, seen, markSeen, toggleTheme, tz, tzSetting, setTz } = usePrefs();
  const toast = useToast();
  const [tab, setTab, settleTab] = useSavedTab(startLang);
  const { isMobile, isWide } = useViewport();
  const { sideRail, dockOpen, toggleRail, toggleDock } = useWideLayout();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleHidden = useTitleHidden(titleRef);
  const searchRef = useRef<HTMLInputElement>(null);

  /* ---------------------------------------------------------- data */
  const [oldDigest, setOldDigest] = useState<{ section: SectionId; key: string; digest: Digest } | null>(null);
  const [calendar, setCalendar] = useState<{ events: CalendarEvent[]; notes: string[] }>({ events: [], notes: [] });
  const [interests, setInterests] = useState<Interest[]>([]);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  // Guests (VIEWER_PASSWORD, or signed-out in multi-user mode) are read-only. The server enforces
  // it; this just hides controls.
  const [readOnly, setReadOnly] = useState(false);
  const [account, setAccount] = useState<Account>({ mode: "single", user: null, admin: false });
  const [accountKnown, setAccountKnown] = useState(false);
  const [refreshing, setRefreshing] = useState<SectionId | null>(null);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [signIn, setSignIn] = useState(false);
  useEffect(() => {
    const on = () => setSignIn(true);
    window.addEventListener("ih-signin", on);
    return () => window.removeEventListener("ih-signin", on);
  }, []);

  // The app opens offline (accounts mode: a password-protected page is never kept on the device).
  useEffect(() => (account.mode === "multi" && process.env.NODE_ENV === "production" ? startOffline() : undefined), [account.mode]);

  // The calendar follows the tab (shared tabs: their market groups, not personal earnings dates).
  const calTab = useRef<SectionId>("interests");
  const loadCalendar = useCallback(() => api<{ events: CalendarEvent[]; notes: string[] }>(`/api/calendar?section=${calTab.current}`).then(setCalendar).catch(() => {}), [api]);
  const loadInterests = useCallback(() => api<{ interests: Interest[] }>("/api/interests").then((j) => setInterests(j.interests)).catch(() => {}), [api]);

  // Initial load waits for prefs (read state) so "new" dots are computed correctly.
  useEffect(() => {
    if (!ready || needPassword) return;
    loadCalendar();
    loadInterests();
    Promise.all([api<Account>("/api/me").catch(() => null), api<{ role?: "owner" | "viewer" | null }>("/api/status").catch(() => null)]).then(([me, st]) => {
      if (me) setAccount(me);
      setAccountKnown(true);
      if (me?.catchUp) waitForBriefing(me.catchUp);
      // One language per account: a device with no explicit choice adopts the saved one; otherwise the
      // device's choice is saved (it drives alert emails and which translations the scheduler keeps).
      if (me?.user || (me?.mode === "single" && st?.role !== "viewer")) {
        api<Settings>("/api/settings")
          .then((s) => {
            const chosen = lsGet<string | null>("ih-lang", null, isStringOrNull);
            if (!chosen && isLang(s.briefingLanguage) && s.briefingLanguage !== lang) setLang(s.briefingLanguage);
            else if (s.briefingLanguage !== lang) api("/api/settings", { method: "PUT", body: JSON.stringify({ briefingLanguage: lang }) }).catch(() => {});
            // Time zone: same rule (a device without its own choice adopts the account's).
            const zoneChosen = lsGet<string | null>("ih-tz", null, isStringOrNull);
            if (!zoneChosen && s.timeZone && s.timeZone !== tzSetting) setTz(s.timeZone);
            else if (zoneChosen && s.timeZone !== tzSetting) api("/api/settings", { method: "PUT", body: JSON.stringify({ timeZone: tzSetting }) }).catch(() => {});
            // How much to read: same rule.
            const mode = lsGet<string | null>(READING_KEY, null, isStringOrNull);
            if (mode === null && isReading(s.reading)) setReading(s.reading);
            else if (isReading(mode) && mode !== s.reading) api("/api/settings", { method: "PUT", body: JSON.stringify({ reading: mode }) }).catch(() => {});
            // The home market: same rule.
            if (home === "auto" && isHomeChoice(s.home)) setHome(s.home);
            else if (home !== "auto" && home !== s.home) api("/api/settings", { method: "PUT", body: JSON.stringify({ home }) }).catch(() => {});
            // The device's own zone, for "auto": the 07:00 emails go out at 07:00 there (saved only when it changes).
            const dz = deviceZone();
            if (dz !== s.deviceZone) api("/api/settings", { method: "PUT", body: JSON.stringify({ deviceZone: dz }) }).catch(() => {});
          })
          .catch(() => {});
      }
      // Signed-out visitors land on a section they can read (Vietnam for Vietnamese readers), unless
      // they picked a tab before.
      if (me?.mode === "multi") settleTab(!!me.user, lang);
      const viewer = me?.mode === "multi" ? !me.user : st?.role === "viewer";
      setReadOnly(viewer);
      if (!viewer) api<{ holdings: Holding[] }>("/api/portfolio").then((h) => setHoldings(h.holdings)).catch(() => {});
    });
  }, [ready, needPassword, loadCalendar, loadInterests, api]);

  useEffect(() => {
    if (calTab.current === tab) return;
    calTab.current = tab;
    if (ready) loadCalendar();
  }, [tab, ready, loadCalendar]);

  /* ------------------------------------------- what the tab shows */
  const onDataError = useCallback((e: Error) => {
    if (!["401", "signin"].includes(e.message)) setError(e.message);
  }, []);
  const { active, digests, aiFail, paused, offline, liveNews, preds, rulesView, toggleRules, translatingTab, translateFailed, translatingPreds, reloadDigest, waitForBriefing } = useSectionData({
    enabled: ready && !needPassword,
    api,
    lang,
    tab,
    viewingOld: !!oldDigest,
    onError: onDataError,
  });
  const shown = oldDigest?.section === tab ? oldDigest.digest : active;
  // Headlines: the live list (refreshed every 15/30 min without AI), titles translated where the briefing has them.
  // A story page's "Ask about this story" link (`&ask=<n>`): kept until we know who is reading, then typed in, not sent.
  const [askLink, setAskLink] = useState<{ section: SectionId; card: StoryCard; n: number } | null>(null);
  const asked = useStoryLink({
    digests,
    tab,
    open: setTab,
    onGone: useCallback(() => toast(t("story.linkGone")), [toast, t]),
    onAsk: useCallback((section: SectionId, card: StoryCard, n: number) => setAskLink({ section, card, n }), []),
  });
  const lists = useMemo(() => Object.fromEntries(SECTION_IDS.map((s) => [s, newsFor(digests[s], liveNews[s])])), [digests, liveNews]);
  const activeList = useMemo(() => (oldDigest?.section === tab ? { at: oldDigest.digest.generatedAt, items: oldDigest.digest.news } : newsFor(active, liveNews[tab])), [oldDigest, tab, active, liveNews]);
  const { newIds, interestsNew, badge, markAllRead } = useNewHeadlines({ ready, seen, markSeen, lists, active: activeList, tab });
  const allCalls = useMemo(() => SECTION_IDS.flatMap((s) => callsOf(preds[s] ?? [])), [preds]);
  // Show the skeleton until preferences (and the saved password) are loaded, so nothing renders and fires requests early.
  const loading = !ready || (!needPassword && active === undefined);
  const isHome = tab === "interests";
  // v19 digests (story cards) read news first: big picture, stories, markets, predictions. Older ones keep the v18 layout.
  const v19 = layoutOf(shown) === "stories";
  // Without AI (V_33) the same layout holds the stories as the outlets reported them.
  const plain = isPlain(shown);
  const newsFirst = v19 || plain;
  // Calm (V_37): the big picture and three stories, then the end. None of the market blocks render or poll.
  const calm = reading === "calm";
  const storyLinks = useMemo<StoryLinks | undefined>(() => (v19 && shown ? { related: (tk) => relatedStories(tk, shown.stories, shown.news), open: focusStory } : undefined), [v19, shown]);
  // Multi-user mode: My Interests is personal, so signed-out visitors get a sign-in invitation there.
  const gated = isHome && account.mode === "multi" && !account.user && accountKnown;

  /* -------------------------------------------------------- prices */
  const plan = useMemo(() => stripPlan(shown, tab), [shown, tab]);
  const stripSyms = useMemo(() => (calm ? planSymbols(plan).filter((s) => CALM_INDEX[tab].includes(s)) : planSymbols(plan)), [plan, calm, tab]);
  const live = useLiveQuotes(stripSyms);
  const strip = useMemo(() => buildStripRows(shown, plan, live), [shown, plan, live]);
  const liveQuotes = useMemo(() => (shown ? withLive(shown.quotes, live) : []), [shown, live]);
  // Story market lines may name a macro symbol (VIX, oil, the dollar): the same overlay as the strip.
  const fell = useMemo(() => (oldDigest ? null : bigFall(liveQuotes, Date.now())), [liveQuotes, oldDigest]);
  const storyQuotes = useMemo(() => (shown ? [...liveQuotes, ...withLive(shown.macro ?? [], live)] : []), [shown, liveQuotes, live]);
  const interestsDigest = digests.interests;
  const interestsLive = useMemo(() => (interestsDigest ? withLive(interestsDigest.quotes, live) : []), [interestsDigest, live]);
  const chartSymbols = useMemo(() => chartSymbolsFor(interests), [interests]);
  const watchSymbols = useMemo(() => [...new Set([...interests.flatMap((i) => i.tickers), ...holdings.map((h) => h.symbol)])], [interests, holdings]);
  const allDigests = useMemo(() => SECTION_IDS.map((s) => digests[s]).filter((d): d is Digest => !!d), [digests]);
  const quoteFor = (sym: string) => allDigests.flatMap((d) => [...d.quotes, ...(d.macro ?? [])]).find((q) => q.symbol === sym);
  // Market tabs show their market's date (Vietnam: Hanoi, US: New York), so the date matches the
  // session pill; My Interests and World use the reader's own date.
  const dateStr = useMemo(() => {
    if (!ready) return "";
    const timeZone = tab === "vn" ? "Asia/Ho_Chi_Minh" : tab === "us" ? "America/New_York" : undefined;
    return new Intl.DateTimeFormat(langInfo(lang).locale, { weekday: "long", month: "long", day: "numeric", timeZone }).format(new Date());
  }, [ready, lang, tab]);

  /* ------------------------------------------------------- actions */
  const switchTab = useCallback(
    (s: SectionId) => {
      setTab(s);
      setOldDigest(null);
      window.scrollTo({ top: 0, behavior: glide() });
    },
    [setTab],
  );
  // One way to start a question: the docked panel on wide screens (reopened if hidden), the sheet elsewhere.
  const [askReq, setAskReq] = useState<AskRequest | null>(null);
  const openAsk = useCallback(
    (q?: string, story?: AskAbout, draft?: boolean) => {
      if (isWide) {
        toggleDock(true);
        setAskReq({ q, n: Date.now(), story, draft });
      } else setSheet({ kind: "ask", q, story, draft });
    },
    [isWide, toggleDock],
  );
  useEffect(() => {
    if (!askLink || !accountKnown) return;
    setAskLink(null);
    if (readOnly) return account.mode === "multi" ? setSignIn(true) : undefined;
    const { section, card, n } = askLink;
    openAsk(storyQuestions(card, t)[n], { section, id: card.id, title: card.title }, true);
  }, [askLink, accountKnown, readOnly, account.mode, openAsk, t]);
  // The headlines list sits at the end of the page: jump there from the sidebar, the top bar or "N".
  const jumpToNews = useCallback(() => document.getElementById("headlines")?.scrollIntoView({ behavior: glide(), block: "start" }), []);
  const openTicker = useCallback((symbol: string) => setSheet({ kind: "ticker", symbol }), []);

  /* ------------------------------------------------------ listening */
  // The player keeps what was on the page when it started, so it goes on when the reader opens another tab.
  const [play, setPlay] = useState<{ section: SectionId; what: string; from: PlaySource; n: number } | null>(null);
  const dayWords = useRef<DayWords | null>(null);
  const onDayLines = useCallback((d: DayWords | null) => void (dayWords.current = d), []);
  const [speaks, setSpeaks] = useState(false);
  useEffect(() => {
    const can = "speechSynthesis" in window;
    setSpeaks(can);
    // Both must open without a network too, so their files come once the page is quiet.
    const id = window.setTimeout(() => void Promise.all([loadSaved(), can && loadPlayer(), restOfEnglish()]).catch(() => {}), 5000);
    return () => window.clearTimeout(id);
  }, []);
  const listening = useMemo<Listening | null>(() => {
    if (!speaks) return null;
    const on = play?.section === tab ? play.what : null;
    return {
      on,
      toggle: (what) => {
        if (on === what) return setPlay(null);
        if (!shown || gated) return;
        const hero = heroOf(shown, t, calm);
        wakeVoice();
        setPlay({
          section: tab,
          what,
          n: Date.now(),
          from: { digest: shown, reading, lang, top: [hero.headline, ...hero.summary], topLang: plain ? lang : (shown.language ?? "en"), extra: (calm && !oldDigest && steadyText(shown, storyQuotes, t, lang)) || undefined, day: oldDigest ? null : dayWords.current },
        });
      },
    };
  }, [speaks, play, tab, shown, gated, t, lang, calm, reading, plain, oldDigest, storyQuotes]);
  const jumpToPart = (id: string) => {
    if (!play) return;
    if (tab !== play.section) switchTab(play.section);
    window.setTimeout(() => {
      const el = [...document.querySelectorAll<HTMLElement>("main [data-place]")].find((e) => e.dataset.place === id);
      if (el) showPart(el);
    }, tab === play.section ? 0 : 400);
  };

  const rs = refreshState(account, tab, t, lang, new Date(), tz);
  const refresh = useCallback(
    async (s: SectionId) => {
      setRefreshing(s);
      setError("");
      try {
        const r = await api<{ results: { ok: boolean; error?: string; keptAi?: boolean }[]; quota?: Account["refresh"] }>(`/api/refresh?section=${s}&lang=${lang}`, { method: "POST" });
        if (r.quota) setAccount((a) => ({ ...a, refresh: r.quota }));
        const failed = r.results?.find((x) => !x.ok);
        if (failed) setError(failed.error ?? "Refresh failed");
        setOldDigest(null);
        await Promise.all([reloadDigest(s), loadCalendar()]);
        // Users see how many presses they have left after each one.
        const left = r.quota && !account.admin ? { n: r.quota.left, limit: r.quota.limit } : null;
        if (!failed) toast(r.results?.[0]?.keptAi ? t("refresh.keptAi") + (left ? ` ${t("refresh.left", left)}.` : "") : left ? t("refresh.doneLeft", left) : t("toast.updated"));
      } catch (e) {
        const m = (e as Error).message;
        if (m === "wait") toast(rs.waitText ?? rs.limitText);
        else if (m === "limit") toast(rs.limitText);
        else if (m === "busy") toast(t("ai.busy"));
        else if (!["401", "signin"].includes(m)) setError(m);
      } finally {
        setRefreshing(null);
      }
    },
    [api, reloadDigest, loadCalendar, toast, t, lang, account.admin, rs.waitText, rs.limitText],
  );
  const refreshUi: RefreshUi | null = rs.can
    ? { busy: !!refreshing, disabled: !!refreshing || rs.blocked, title: rs.title, left: !account.admin && rs.quota ? rs.quota.left : undefined, run: () => refresh(tab) }
    : null;

  const pickHistory = async (key: string | null) => {
    setSheet(null);
    if (!key) return setOldDigest(null);
    try {
      const j = await api<{ digest: Digest | null }>(`/api/digest?section=${tab}&at=${key}`);
      if (j.digest) setOldDigest({ section: tab, key, digest: j.digest });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Follow/unfollow from search and stock pages. The personal briefing is refreshed once, when the
  // search sheet closes, not on every tap (each refresh of a new interest set is one AI call).
  const followDirty = useRef(false);
  const follow = useFollow(interests, readOnly, (list) => {
    setInterests(list);
    followDirty.current = true;
  });
  const closeSearch = useCallback(() => {
    setSheet(null);
    if (followDirty.current) {
      followDirty.current = false;
      switchTab("interests");
      waitForBriefing();
    }
  }, [waitForBriefing, switchTab]);

  const frame: FrameActions = {
    section: switchTab,
    search: () => setSheet({ kind: "search" }),
    palette: () => setSheet({ kind: "palette" }),
    track: () => setSheet({ kind: "track" }),
    settings: () => setSheet({ kind: "settings" }),
    news: jumpToNews,
  };
  useShortcuts({
    sheetOpen: !!sheet,
    palette: () => setSheet((cur) => (cur?.kind === "palette" ? null : { kind: "palette" })),
    section: switchTab,
    refresh: rs.can ? () => refresh(tab) : undefined,
    findInNews: () => {
      jumpToNews();
      setTimeout(() => searchRef.current?.focus(), 250);
    },
    track: frame.track,
    theme: toggleTheme,
    listen: () => listening?.toggle("day"),
    ask: readOnly ? undefined : () => openAsk(),
    catchup: () => setSheet({ kind: "catchup" }),
    news: jumpToNews,
    step: stepStory,
    rail: isWide ? toggleRail : undefined,
    dock: isWide && !readOnly ? () => toggleDock() : undefined,
    help: () => setSheet({ kind: "settings", tab: "shortcuts" }),
  });
  const paletteActions: PaletteActions = useMemo(
    () => ({
      section: switchTab,
      ticker: openTicker,
      ask: (q?: string) => openAsk(q),
      catchup: () => setSheet({ kind: "catchup" }),
      searchNews: (q: string) => {
        jumpToNews();
        window.dispatchEvent(new CustomEvent("ih-search", { detail: q }));
      },
      refresh: rs.can ? () => refresh(tab) : undefined,
      theme: toggleTheme,
      track: () => setSheet({ kind: "track" }),
      saved: () => setSheet({ kind: "saved" }),
      settings: (tabName?: SettingsTab) => setSheet({ kind: "settings", tab: tabName }),
    }),
    [switchTab, openTicker, refresh, tab, toggleTheme, rs.can, openAsk, jumpToNews],
  );

  /* -------------------------------------------------------- layout */
  const unread = calm ? () => 0 : badge;
  const guestChip = readOnly && account.mode !== "multi";
  const editHoldings = () => setSheet({ kind: "settings", tab: "holdings" });
  // Side cards: in the right rail on larger screens, inline (between the briefing parts) on phones.
  // US sectors: the heatmap and, on tabs whose gauge breadth is US sectors, the gauge's live breadth.
  const usSectors = tab === "us" || tab === "interests";
  const sectorLive = useSectorQuotes(usSectors && !!shown && !calm);
  const gauge = useMemo(() => (usSectors ? liveMood(shown?.gauge, sectorLive) : shown?.gauge), [usSectors, shown, sectorLive]);
  const marketCards = shown && !calm && (
    <>
      <MoodGaugeCard gauge={gauge} />
      {isHome && !readOnly && <PortfolioCard holdings={holdings} onEdit={editHoldings} onOpen={openTicker} />}
      {isHome && readOnly && account.mode === "multi" && <SignInCard />}
      <Movers movers={shown.analysis.movers} quotes={liveQuotes} onTicker={openTicker} />
      {usSectors && <SectorHeatmap sectors={shown.sectors} live={sectorLive} onOpen={openTicker} />}
    </>
  );
  const aheadCards = shown && (
    <>
      <UpNext events={calendar.events} notes={calendar.notes} timeZone={marketTz(tab)} section={tab} />
      <WatchNext items={shown.analysis.watchNext} />
    </>
  );

  return (
    <AccountCtx.Provider value={account}>
      <ListeningCtx.Provider value={listening}>
      <div className="skips">
        <a href="#main" onClick={(e) => skipTo(e, "main")}>{t("nav.skip")}</a>
        {newsFirst && !loading && <a href="#stories-h" onClick={(e) => skipTo(e, "stories-h")}>{t("nav.skipStories")}</a>}
      </div>
      <Ambient section={tab} />
      {!isWide && <TopBar tab={tab} brand={isMobile && titleHidden ? t(sectionName(tab)) : "InvestHepi"} badge={unread} newCount={newIds.size} hasBriefing={!!shown} guestChip={guestChip} refresh={refreshUi} actions={frame} />}

      {refreshing && (
        <div className="progress" role="progressbar" aria-label={t("nav.refreshing")}>
          <i />
        </div>
      )}

      <div className={isWide ? `shell${sideRail ? " rail" : ""}${readOnly ? " nodock" : !dockOpen ? " dockclosed" : ""}` : undefined}>
        {isWide && <Sidebar tab={tab} rail={sideRail} toggleRail={toggleRail} badge={unread} newIds={newIds} news={calm ? null : (activeList?.items ?? null)} guestChip={guestChip} refresh={refreshUi} actions={frame} />}
        <main className="page" id="main" tabIndex={-1}>
          <div className="page-head">
            <div className="page-title">
              <div className="eyebrow" suppressHydrationWarning>
                {dateStr}
              </div>
              <h1 className="large-title" ref={titleRef}>
                {t(sectionName(tab))}
              </h1>
            </div>
            <div className="page-head-side">
              {/* Signed-out readers see it too (tapping asks them to sign in); a read-only guest in password mode doesn't. */}
              {tab !== "interests" && accountKnown && (account.mode === "multi" || !readOnly) && (
                <SubscribeButton section={tab} on={!!account.mail?.[tab]} onChange={(mail) => setAccount((a) => ({ ...a, mail }))} />
              )}
              {/* World spans many exchanges with different hours, so there's no single open/closed. */}
              {tab !== "world" && !calm && <StatusPill market={tab === "vn" ? "vn" : "us"} />}
            </div>
          </div>

          {shown && !gated && !newsFirst && !calm && <MarketStrip groups={strip.groups} macro={strip.macro} onOpen={openTicker} />}
          {isHome && !gated && !readOnly && (
            <button className="ss-bar" onClick={frame.search}>
              <IconSearch />
              <span>{t("search.placeholder")}</span>
            </button>
          )}

          {ready && <NewHere />}
          {ready && !needPassword && (shown || loading) && !gated && <ReadingLine />}

          {offline && !oldDigest && (
            <div className="banner info" role="status">
              <IconAlert />
              <span>{active ? t("off.banner", { time: timeAt(active.generatedAt, { date: true }) }) : t("off.none")}</span>
            </div>
          )}
          {error && (
            <div className="banner">
              <IconAlert />
              <span style={{ wordBreak: "break-word" }}>{error}</span>
              <button onClick={() => setError("")}>✕</button>
            </div>
          )}
          {providerNoteFor(shown, account.admin) && !oldDigest && (
            <div className="banner">
              <IconAlert />
              <span style={{ wordBreak: "break-word" }}>{providerNoteFor(shown, account.admin)}</span>
            </div>
          )}

          {/* Apart from the briefing: it needs neither the database nor the AI, so it is here on a day both are not. */}
          {ready && !needPassword && tab === "world" && !oldDigest && home !== "none" && <HomeBlock short={isMobile} onLines={onDayLines} onTab={switchTab} onTicker={openTicker} />}

          {loading ? (
            // New boxes with the words: the first ones would jump down as the lines above them arrive.
            <Skeleton key={ready ? "words" : "wait"} />
          ) : gated ? (
            <InterestsGate onBrowse={() => switchTab(lang === "vi" ? "vn" : "world")} />
          ) : !shown ? (
            // Offline with nothing saved: the note above says it; "on its way" would not be true.
            offline ? null : !rs.can ? (
              <div className="card empty">
                <div className="empty-orb" />
                <h2>{t("empty.waitTitle")}</h2>
                <p>{t("empty.waitBody")}</p>
              </div>
            ) : (
              <div className="card empty">
                <div className="empty-orb" />
                <h2>{t("empty.title")}</h2>
                <p>{t("empty.body")}</p>
                <button className="btn-primary" onClick={() => refresh(tab)} disabled={!!refreshing}>
                  {refreshing ? t("empty.working") : t("empty.cta")}
                </button>
                {/* Setup steps are for whoever runs the app, not for every signed-in user. */}
                {(account.mode !== "multi" || account.admin) && <SetupChecklist />}
              </div>
            )
          ) : (
            <>
              {interestsDigest && !calm && (
                <div style={{ display: isHome && !oldDigest ? undefined : "none" }}>
                  <SinceLastVisit digest={interestsDigest} calls={callsOf(preds.interests ?? [])} quotes={interestsLive} newCount={interestsNew} onTicker={openTicker} />
                </div>
              )}
              <Briefing
                digest={shown}
                quotes={storyQuotes}
                translating={translatingTab === tab}
                translateFailed={translateFailed}
                aiFailedAt={oldDigest ? null : (aiFail[tab] ?? null)}
                paused={!oldDigest && !!paused[tab]}
                rulesView={rulesView}
                onToggleRules={(on) => toggleRules(tab, on)}
                viewingOld={!!oldDigest}
                onBackToLatest={() => setOldDigest(null)}
                onHistory={() => setSheet({ kind: "history" })}
                onCatchUp={() => setSheet({ kind: "catchup" })}
              />
              {/* A past briefing keeps its own day; these are today's numbers. */}
              {(tab === "vn" || tab === "us") && !oldDigest && !calm && <DayCard key={tab} market={tab} short={isMobile} onLines={onDayLines} />}
              {newsFirst && (
                <>
                  {plain ? <PlainStories digest={shown} quotes={storyQuotes} onTicker={openTicker} /> : <StoryList asked={asked} digest={shown} quotes={storyQuotes} onTicker={openTicker} past={!!oldDigest} onAsk={readOnly || oldDigest ? undefined : (q, c) => openAsk(q, { section: tab, id: c.id, title: c.title })} />}
                  {!calm && (
                    <section className="markets" aria-labelledby="markets-h">
                      <h2 className="section-label" id="markets-h">
                        {t("story.marketsTitle")}
                      </h2>
                      <MarketStrip groups={strip.groups} macro={strip.macro} onOpen={openTicker} />
                      <div className="market-cards">{marketCards}</div>
                    </section>
                  )}
                </>
              )}
              {fell && <LongOffer quote={fell} />}
              {!oldDigest && !calm && <PredictionsCard sets={preds[tab]} section={tab} onTicker={openTicker} onTrack={frame.track} translating={translatingPreds === tab} foldable={newsFirst && isMobile && reading !== "full"} stories={storyLinks} />}
              {calm ? (
                // Older briefings have no story cards: their first events, then the same end.
                !newsFirst && (
                  <>
                    <Events events={shown.analysis.events.slice(0, CALM_STORIES)} news={shown.news} />
                    <CalmEnd more={0} />
                  </>
                )
              ) : (
                <>
                  <ScenariosCard scenarios={shown.analysis.scenarios} />
                  {isHome && <ChartCard symbols={chartSymbols} quotes={liveQuotes} onOpen={openTicker} />}
                  {isHome && <Watchlist symbols={watchSymbols} quotes={liveQuotes} technicals={shown.technicals} outlook={callsOf(preds.interests ?? [])} onOpen={openTicker} />}
                  <div className="grid">
                    <div>
                      {isMobile && !newsFirst && marketCards}
                      {!newsFirst && <Events events={shown.analysis.events} news={shown.news} />}
                      {isMobile && aheadCards}
                      <Headlines
                        onTicker={openTicker}
                        digest={shown}
                        items={activeList?.items ?? shown.news}
                        interests={interests}
                        newIds={newIds}
                        searchRef={searchRef}
                        onExplain={readOnly ? undefined : (title) => openAsk(t("ask.explain", { title }))}
                        onMarkRead={() => activeList && markAllRead(activeList)}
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
              )}
              <ReadingFoot onSaved={() => setSheet({ kind: "saved" })} />
            </>
          )}

          <Footer feed={account.mode === "multi" ? linkSection(tab) : null} />
        </main>
        {/* Ask AI stays mounted when hidden, so it slides away and back (and keeps the conversation);
            folded, it's a slim rail whose button sits where the close button was. */}
        {isWide && !readOnly && (
          <aside className={`chat-dock${dockOpen ? "" : " closed"}`}>
            <button className="icon-btn dock-open" onClick={() => toggleDock(true)} aria-label={`${t("ui.showChat")} (])`} title={`${t("ui.showChat")} (])`} tabIndex={dockOpen ? -1 : 0} aria-hidden={dockOpen}>
              <IconPanelRight />
            </button>
            <div className="dock-panel" inert={!dockOpen}>
              <AskPanel docked digest={shown} calls={callsOf(preds[tab] ?? [])} calendar={calendar.events} section={tab} request={askReq} onClose={() => toggleDock(false)} closeLabel={`${t("ui.hideChat")} (])`} />
            </div>
          </aside>
        )}
      </div>

      {play && <Player key={play.n} what={play.what} from={play.from} here={play.section === tab && !oldDigest} onJump={jumpToPart} onClose={() => setPlay(null)} />}
      <TabBar tab={tab} badge={unread} readOnly={readOnly} sheet={sheet?.kind} section={switchTab} track={frame.track} ask={() => openAsk()} />

      {!readOnly && !isWide && (
        <button className="ask-fab" onClick={() => openAsk()} aria-label={t("ask.title")}>
          <IconSparkles /> <span className="fab-text">{t("ask.title")}</span> <kbd>A</kbd>
        </button>
      )}

      {needPassword && account.mode !== "multi" && <PasswordSheet />}
      {signIn && <SignInSheet onClose={() => setSignIn(false)} />}
      {sheet?.kind === "settings" && (
        <SettingsSheet
          readOnly={readOnly}
          initialTab={sheet.tab}
          prefillSymbol={sheet.symbol}
          onClose={() => setSheet(null)}
          onInterestsSaved={() => {
            setSheet(null);
            switchTab("interests");
            loadInterests();
            waitForBriefing();
          }}
          onHoldingsSaved={setHoldings}
        />
      )}
      {sheet?.kind === "track" && <TrackSheet onClose={() => setSheet(null)} section={tab} />}
      {sheet?.kind === "saved" && <SavedSheet onClose={() => setSheet(null)} />}
      {sheet?.kind === "history" && <HistorySheet section={tab} current={oldDigest?.key ?? null} onPick={pickHistory} onClose={() => setSheet(null)} />}
      {sheet?.kind === "ticker" && (
        <TickerSheet
          symbol={sheet.symbol}
          quote={quoteFor(sheet.symbol)}
          digests={allDigests}
          calls={allCalls}
          onClose={() => (sheet.back === "search" ? setSheet({ kind: "search" }) : followDirty.current ? closeSearch() : setSheet(null))}
          onAlert={readOnly ? undefined : (symbol) => setSheet({ kind: "settings", tab: "alerts", symbol })}
          action={<FollowButton symbol={sheet.symbol} name={symLabel(sheet.symbol)} region={sheet.symbol.endsWith(".VN") ? "vn" : "intl"} type={sheet.symbol.startsWith("^") ? "INDEX" : undefined} follow={follow} label />}
        />
      )}
      {sheet?.kind === "search" && <StockSearchSheet onClose={closeSearch} onOpen={(symbol) => setSheet({ kind: "ticker", symbol, back: "search" })} follow={follow} readOnly={readOnly} />}
      {sheet?.kind === "ask" && <AskSheet onClose={() => setSheet(null)} initial={sheet.q} story={sheet.story} draft={sheet.draft} digest={shown} calls={callsOf(preds[tab] ?? [])} calendar={calendar.events} section={tab} />}
      {sheet?.kind === "catchup" && shown && (
        <CatchUp
          digest={shown}
          calls={callsOf(preds[tab] ?? [])}
          calendar={calendar.events}
          quotes={liveQuotes}
          onClose={() => setSheet(null)}
          onAsk={() => {
            setSheet(null);
            openAsk();
          }}
        />
      )}
      {sheet?.kind === "palette" && <CommandPalette onClose={() => setSheet(null)} tickers={chartSymbols} actions={paletteActions} readOnly={readOnly} />}
      </ListeningCtx.Provider>
    </AccountCtx.Provider>
  );
}
