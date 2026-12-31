"use client";

/**
 * The page's state, one concern per hook (page.tsx composes them). Each hook owns its state and
 * the effects that keep it in sync; nothing here renders.
 */
import { oneKeys } from "../prefs";
import { lsTry } from "@/lib/ls-shape";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Account } from "@/components/account";
import { focusStory } from "@/components/story-links";
import type { T } from "@/lib/i18n/core";
import { readStoryLink, type StoryLink } from "@/lib/stories/link";
import type { StoryCard } from "@/lib/stories/types";
import { SECTION_IDS, type Digest, type SectionId } from "@/lib/types";
import { dateFmt } from "@/lib/intl";

export type Api = <R = unknown>(url: string, init?: RequestInit) => Promise<R>;

const TAB_KEY = "ih-tab";

/* -------------------------------------------------------------- layout */

/** Which layout fits the viewport. Only the matching one renders, so widgets don't mount (and poll) twice. */
export function useViewport() {
  const [isMobile, setIsMobile] = useState(false); // < 720px: bottom tab bar
  const [isWide, setIsWide] = useState(false); // ≥ 1280px: sidebar + docked Ask AI
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 719px)");
    const wq = window.matchMedia("(min-width: 1280px)");
    const on = () => {
      setIsMobile(mq.matches);
      setIsWide(wq.matches);
    };
    on();
    mq.addEventListener("change", on);
    wq.addEventListener("change", on);
    return () => {
      mq.removeEventListener("change", on);
      wq.removeEventListener("change", on);
    };
  }, []);
  return { isMobile, isWide };
}

/** Wide screens: the sidebar can fold to an icon rail ("[") and the Ask AI dock can hide ("]"), saved per device. */
export function useWideLayout() {
  const [sideRail, setSideRail] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  useEffect(() => {
    lsTry(() => {
      setSideRail(localStorage.getItem("ih-side") === "rail");
      setDockOpen(localStorage.getItem("ih-dock") !== "closed");
    });
  }, []);
  const toggleRail = useCallback(() => {
    setSideRail((r) => {
      lsTry(() => localStorage.setItem("ih-side", r ? "open" : "rail"));
      return !r;
    });
  }, []);
  const toggleDock = useCallback((open?: boolean) => {
    setDockOpen((d) => {
      const next = open ?? !d;
      lsTry(() => localStorage.setItem("ih-dock", next ? "open" : "closed"));
      return next;
    });
  }, []);
  return { sideRail, dockOpen, toggleRail, toggleDock };
}

/** Set while somebody is signed in on this device, so that the next visit opens on the right section at once. */
const SIGNED_IN_KEY = "ih-in";

/**
 * The section this visit opens on: the one open last time. Visitors have no interests to show, so they get one they can read (Vietnam for
 * Vietnamese readers). `guess`: we took them for a visitor only because this device has no mark yet; corrected when the account is known.
 */
export function landingTab(lang: string): { tab: SectionId; guess: boolean } {
  let saved: string | null = null;
  let signedIn = false;
  lsTry(() => {
    saved = localStorage.getItem(TAB_KEY);
    signedIn = localStorage.getItem(SIGNED_IN_KEY) !== null;
  });
  if (saved && saved !== "interests" && (SECTION_IDS as string[]).includes(saved)) return { tab: saved as SectionId, guess: false };
  if (signedIn || !document.documentElement.hasAttribute("data-accounts")) return { tab: "interests", guess: false };
  return { tab: visitorTab(lang), guess: true };
}
const visitorTab = (lang: string): SectionId => (lang === "vi" ? "vn" : "world");
/** Before the account is known: may this reader have My Interests? A private copy, or somebody signed in here before. */
export function mayBePersonal(): boolean {
  let signedIn = false;
  lsTry(() => void (signedIn = localStorage.getItem(SIGNED_IN_KEY) !== null));
  return signedIn || !document.documentElement.hasAttribute("data-accounts");
}
/** The section once the account is known. `guess`: the one we opened because we took the reader for a visitor. */
export const settledTab = (now: SectionId, signedIn: boolean, guess: SectionId | null, lang: string): SectionId => (signedIn ? (now === guess ? "interests" : now) : now === "interests" ? visitorTab(lang) : now);
export const noteSignedIn = (yes: boolean) => lsTry(() => (yes ? localStorage.setItem(SIGNED_IN_KEY, "1") : localStorage.removeItem(SIGNED_IN_KEY)));

/** The open section, set before the first paint of the app (V_41: it moved the page twice on a slow phone) and saved on every change. */
export function useSavedTab(startLang: () => string) {
  const [tab, setTab] = useState<SectionId>("interests");
  const guessed = useRef<SectionId | null>(null);
  useLayoutEffect(() => {
    const l = landingTab(startLang());
    if (l.guess) guessed.current = l.tab;
    setTab(l.tab);
    // Once, at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => lsTry(() => localStorage.setItem(TAB_KEY, tab)), [tab]);
  /** Once the account is known: a visitor leaves "My Interests", and somebody signed in whom we took for a visitor goes there, unless they moved on already. */
  const settle = useCallback((signedIn: boolean, lang: string) => {
    noteSignedIn(signedIn);
    const guess = guessed.current; // read now: the updater runs later
    guessed.current = null;
    setTab((now) => settledTab(now, signedIn, guess, lang));
  }, []);
  /** Chosen (a tap, a link to a story): no longer our guess. */
  const open = useCallback((s: SectionId) => {
    guessed.current = null;
    setTab(s);
  }, []);
  return [tab, open, settle] as const;
}

/**
 * A shared link to one story (lib/stories/link.ts): open its section, then scroll to the card once that
 * briefing is here; `onGone` when the story has left the list, `onAsk` for a link that carries a question. The address is cleaned at once, so a
 * reload doesn't jump again. Returns the story asked for, for the rest of the visit (Calm shows it although it shows few).
 */
export function useStoryLink(o: { digests: Partial<Record<SectionId, Digest | null>>; tab: SectionId; open: (s: SectionId) => void; onGone: () => void; onAsk: (section: SectionId, card: StoryCard, n: number) => void }): string | null {
  const { digests, tab, open, onGone, onAsk } = o;
  const [link, setLink] = useState<StoryLink | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  useEffect(() => {
    const l = readStoryLink(window.location.search);
    if (!l) return;
    window.history.replaceState(null, "", window.location.pathname);
    setLink(l);
    setAsked(l.id);
    open(l.section);
  }, [open]);
  const digest = link ? digests[link.section] : undefined;
  useEffect(() => {
    if (!link || tab !== link.section || digest === undefined) return;
    setLink(null);
    const card = digest?.stories?.find((c) => c.id === link.id);
    if (!card) return onGone();
    if (link.ask !== undefined) onAsk(link.section, card, link.ask);
    // After the cards are on the page and the first layout has settled.
    window.setTimeout(() => focusStory(link.id), 300);
  }, [link, tab, digest, onGone, onAsk]);
  return asked;
}

/**
 * The link in every email that says where to turn it off (`/#alerts`, MAIL_OFF_PATH in lib/alerts.ts): opens the alert settings once we
 * know who is reading. A signed-out reader signs in first; Google brings them back to the plain front page, so this visit remembers it.
 */
export function useMailLink({ known, mayEdit, open, signIn }: { known: boolean; mayEdit: boolean; open: () => void; signIn: () => void }) {
  const [asked, setAsked] = useState<"link" | "back" | null>(null);
  useEffect(() => {
    const look = () => {
      if (window.location.hash !== "#alerts") return;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      lsTry(() => sessionStorage.setItem(MAIL_LINK_KEY, "1"));
      setAsked("link");
    };
    lsTry(() => sessionStorage.getItem(MAIL_LINK_KEY) && setAsked("back"));
    look();
    window.addEventListener("hashchange", look);
    return () => window.removeEventListener("hashchange", look);
  }, []);
  useEffect(() => {
    if (!asked || !known) return;
    setAsked(null);
    if (mayEdit) {
      lsTry(() => sessionStorage.removeItem(MAIL_LINK_KEY));
      open();
    } else if (asked === "link") signIn();
    // Runs when the reader is known, not when the callbacks change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, known, mayEdit]);
}
const MAIL_LINK_KEY = "ih-mail-link";

/** iOS-style collapsing title: true once the large title has scrolled under the top bar. */
export function useTitleHidden(ref: RefObject<HTMLElement | null>) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHidden(!e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return hidden;
}

/* ----------------------------------------------------------- headlines */

type NewSnap = Partial<Record<SectionId, { at: string; ids: Set<string> }>>;
/** A headline list and its version (the live list's refresh time, or the briefing's). */
export type NewsList = { at: string; items: { id: string }[] };

/**
 * "New" dots. For each version of a section's headline list, which headlines the reader hadn't seen
 * when it arrived (a first visit on this device starts with everything read). Viewing a section for 4
 * seconds marks its headlines seen; the open tab keeps its dots until "mark all read".
 */
export function useNewHeadlines(o: { ready: boolean; seen: Set<string>; markSeen: (ids: string[]) => void; lists: Partial<Record<SectionId, NewsList | null>>; active: NewsList | null | undefined; tab: SectionId }) {
  const { ready, seen, markSeen, lists, active, tab } = o;
  const [newSnap, setNewSnap] = useState<NewSnap>({});
  const firstVisit = useRef<boolean | null>(null);
  useEffect(() => {
    if (ready && firstVisit.current === null) firstVisit.current = seen.size === 0;
  }, [ready, seen]);

  const snapRef = useRef(newSnap);
  snapRef.current = newSnap;
  useEffect(() => {
    const prev = snapRef.current;
    const next = { ...prev };
    const toMark: string[] = [];
    let changed = false;
    for (const s of SECTION_IDS) {
      const d = lists[s];
      if (!d || prev[s]?.at === d.at) continue;
      const fresh = prev[s] === undefined && firstVisit.current;
      next[s] = { at: d.at, ids: fresh ? new Set<string>() : new Set(d.items.filter((n) => !seen.has(n.id)).map((n) => n.id)) };
      if (fresh) toMark.push(...d.items.map((n) => n.id));
      changed = true;
    }
    if (changed) setNewSnap(next);
    if (toMark.length) markSeen(toMark);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lists]);

  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => markSeen(active.items.map((n) => n.id)), 4000);
    return () => clearTimeout(id);
  }, [active, markSeen]);

  /** Unread count per section (the open tab: what was new when its list arrived). */
  const badge = (s: SectionId) => {
    if (s === tab) return newSnap[s]?.ids.size ?? 0;
    const d = lists[s];
    return d ? d.items.filter((n) => !seen.has(n.id)).length : 0;
  };
  const markAllRead = (d: NewsList) => {
    markSeen(d.items.map((n) => n.id));
    setNewSnap((p) => ({ ...p, [tab]: { at: d.at, ids: new Set() } }));
  };
  return { newIds: newSnap[tab]?.ids ?? new Set<string>(), interestsNew: newSnap.interests?.ids.size ?? 0, badge, markAllRead };
}

/* ------------------------------------------------------------- refresh */

export interface RefreshUi {
  busy: boolean;
  disabled: boolean;
  title: string;
  /** Presses left today (users; the admin has no visible count). */
  left?: number;
  run: () => void;
}

/**
 * Who may press Refresh and what the button says. The admin can refresh any section (10 a day);
 * signed-in users only their own My Interests (5 a day, 90 minutes apart, lighter model).
 */
export function refreshState(account: Account, tab: SectionId, t: T, lang: string, now = new Date(), tz?: string) {
  const can = account.admin || (account.mode === "multi" && !!account.user && tab === "interests");
  const quota = account.refresh ?? null;
  const waitUntil = !account.admin && quota?.nextAt && new Date(quota.nextAt) > now ? quota.nextAt : null;
  const blocked = !account.admin && !!quota && (quota.left <= 0 || !!waitUntil);
  const clock = (iso: string) => dateFmt(lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(new Date(iso));
  const waitText = waitUntil ? t("refresh.waitUntil", { time: clock(waitUntil) }) : null;
  const limitText = t("refresh.limit", { limit: quota?.limit ?? 5 });
  const title = account.admin
    ? `${t("nav.refresh")} (R)`
    : waitText
      ? waitText
      : quota && quota.left <= 0
        ? t("refresh.limit", { limit: quota.limit })
        : t("refresh.left", { n: quota?.left ?? 0, limit: quota?.limit ?? 0 });
  return { can, quota, blocked, title, waitText, limitText };
}

/* ----------------------------------------------------------- shortcuts */

export interface Shortcuts {
  /** A sheet is open: only Escape and ⌘K pass through. */
  sheetOpen: boolean;
  palette: () => void;
  section: (s: SectionId) => void;
  refresh?: () => void;
  findInNews: () => void;
  track: () => void;
  theme: () => void;
  listen: () => void;
  ask?: () => void;
  catchup: () => void;
  news: () => void;
  step: (by: 1 | -1) => void;
  rail?: () => void;
  dock?: () => void;
  help: () => void;
}

/** Keyboard shortcuts (listed in Settings → Shortcuts). Always calls the latest handlers. */
export function useShortcuts(h: Shortcuts) {
  const ref = useRef(h);
  ref.current = h;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = ref.current;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        a.palette();
        return;
      }
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      if (a.sheetOpen && e.key !== "Escape") return;
      if (!oneKeys()) return;
      const k = e.key.toLowerCase();
      if (k >= "1" && k <= String(SECTION_IDS.length) && k.length === 1) a.section(SECTION_IDS[Number(k) - 1]);
      else if (k === "r" && a.refresh) a.refresh();
      else if (k === "/") {
        e.preventDefault();
        a.findInNews();
      } else if (k === "t") a.track();
      else if (k === "d") a.theme();
      else if (k === "l") a.listen();
      else if (k === "a" && a.ask) {
        e.preventDefault();
        a.ask();
      } else if (k === "c") a.catchup();
      else if (k === "n") a.news();
      else if (k === "j") a.step(1);
      else if (k === "k") a.step(-1);
      else if (e.key === "[" && a.rail) a.rail();
      else if (e.key === "]" && a.dock) a.dock();
      else if (e.key === "?") a.help();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
