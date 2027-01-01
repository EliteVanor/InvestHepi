"use client";

/**
 * Per-device preferences and helpers: theme, UI language, password, read state, saved headlines.
 * Everything here lives in localStorage (wrapped in try/catch so private mode still works).
 */
import { isNewsItems, isString, isStringArray, isStringOrNull, oneOf } from "@/lib/ls-shape";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { T } from "@/lib/i18n/core";
import { dictT, englishT, loadDict, restOfEnglish } from "@/lib/i18n/load";
import { isLang, langInfo, type LangCode } from "@/lib/languages";
import { HOME_KEY, isHomeChoice, type HomeChoice } from "@/lib/home-id";
import { READING_KEY, isReading, type Reading } from "@/lib/reading";
import type { NewsItem } from "@/lib/types";
import { clockIn, dayClockIn, isZone, resolveZone, sameClock, weekdayTells, zoneName as nameOfZone } from "@/lib/zones";
import { lsGet, lsSet } from "./ls";
import { keepPlace } from "./keep-place";

export type Theme = "system" | "light" | "dark";

/** Calm and Full mark the page (`data-mode`, set before first paint in layout.tsx); Quick is the plain page. */
function markReading(r: Reading) {
  if (r === "quick") document.documentElement.removeAttribute("data-mode");
  else document.documentElement.setAttribute("data-mode", r);
}

const K = { theme: "ih-theme", lang: "ih-lang", pw: "ih-password", seen: "ih-seen", saved: "ih-saved", tz: "ih-tz" };
const MAX_SEEN = 4000;
const MAX_SAVED = 200;

function lsDel(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function detectLang(): LangCode {
  if (typeof navigator === "undefined") return "en";
  const code = navigator.language?.slice(0, 2).toLowerCase();
  return isLang(code) ? code : "en";
}

/** The language this device chose, else the browser's. */
export function startLang(): LangCode {
  const l = lsGet<string | null>(K.lang, null, isStringOrNull);
  return isLang(l) ? l : detectLang();
}
// Fetch the reader's language while React is still starting, so it is usually here by the first render.
if (typeof window !== "undefined") loadDict(startLang()).catch(() => {});

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#000000" : "#f5f5f7");
}

export type TextSize = "standard" | "large" | "largest";
export const TEXT_SIZES: TextSize[] = ["standard", "large", "largest"];
/** The device's text size (`data-size` on the page, set before first paint in layout.tsx). */
export const textSize = (): TextSize => lsGet<TextSize>("ih-size", "standard", oneOf<TextSize>("standard", "large", "largest"));
export function setTextSize(s: TextSize) {
  if (s === "standard") document.documentElement.removeAttribute("data-size");
  else document.documentElement.setAttribute("data-size", s);
  lsSet("ih-size", s);
}

/** High contrast (V_43; `data-contrast` on the page, set before first paint in layout.tsx). Until the reader chooses, the device decides. */
export const highContrast = (): boolean => document.documentElement.getAttribute("data-contrast") === "more";
export function setHighContrast(on: boolean) {
  if (on) document.documentElement.setAttribute("data-contrast", "more");
  else document.documentElement.removeAttribute("data-contrast");
  lsSet("ih-contrast", on ? "more" : "standard");
}

/** Shortcuts with one key can be switched off (V_43): speech input "types" letters. */
export const oneKeys = (): boolean => lsGet<string>("ih-keys", "on", isString) !== "off";
export const setOneKeys = (on: boolean) => lsSet("ih-keys", on ? "on" : "off");

interface Prefs {
  ready: boolean;
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: T;
  /** How much of the day to show (lib/reading.ts). Switching keeps the reader's place on the page. */
  reading: Reading;
  setReading: (r: Reading) => void;
  /** The home market (lib/home-id.ts); "auto": not chosen yet, so a guess is shown as one. */
  home: HomeChoice | "auto";
  setHome: (h: HomeChoice) => void;
  /** Time zone setting ("auto" = the device's) and the zone it resolves to. */
  tzSetting: string;
  tz: string;
  setTz: (setting: string) => void;
  /** Translated name of a zone ("Hanoi", "Hà Nội", "UTC"). */
  zoneName: (tz: string) => string;
  /** "08:15 Hanoi" in the reader's zone (or `tz`). With `day`: "Mon 08:15 Hanoi", and with the date when the weekday alone would not tell. */
  timeAt: (at: string | number | Date, opts?: { tz?: string; day?: boolean; date?: boolean }) => string;
  /** A market time with the reader's in brackets when it differs: "08:15 Hanoi · 01:15 your time". */
  marketTime: (at: string | number | Date, marketTz: string, opts?: { day?: boolean; date?: boolean }) => string;
  needPassword: boolean;
  setPassword: (pw: string) => void;
  forgetPassword: () => void;
  api: <R = unknown>(path: string, init?: RequestInit) => Promise<R>;
  seen: Set<string>;
  markSeen: (ids: string[]) => void;
  saved: NewsItem[];
  toggleSaved: (n: NewsItem) => void;
  /** Headlines from a file; returns how many were new. */
  addSaved: (more: NewsItem[]) => number;
  isSaved: (id: string) => boolean;
}

/** The one answer the head script asked for before this code was here (head-script.ts). Used once; when it failed, the usual request goes out. */
export async function askedInHead(path: string, init?: RequestInit): Promise<Response | undefined> {
  const w = window as unknown as { ihFirst?: { u: string; p: Promise<Response> } };
  if (init || w.ihFirst?.u !== path) return undefined;
  const { p } = w.ihFirst;
  delete w.ihFirst;
  const res = await p.catch(() => undefined);
  return res?.ok ? res : undefined;
}

const Ctx = createContext<Prefs | null>(null);

/** `lang`: a server page's own language (V_39); the app itself takes the reader's choice. */
export function PrefsProvider({ children, lang: pageLang }: { children: ReactNode; lang?: LangCode }) {
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<Theme>("system");
  const [lang, setLangState] = useState<LangCode>(pageLang ?? "en");
  // The words on screen: they change once the chosen language's file is here (the old ones stay until then).
  const [t, setT] = useState<T>(() => englishT);
  const wantLang = useRef<LangCode>("en");
  const showLang = useCallback((l: LangCode) => {
    wantLang.current = l;
    return loadDict(l).then(
      (d) => void (wantLang.current === l && setT(() => dictT(d))),
      () => void (wantLang.current === l && setT(() => englishT)),
    );
  }, []);
  const [tzSetting, setTzSetting] = useState<string>("auto");
  const [reading, setReadingState] = useState<Reading>("quick");
  const [home, setHomeState] = useState<HomeChoice | "auto">("auto");
  const pwRef = useRef("");
  const [needPassword, setNeedPassword] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<NewsItem[]>([]);

  useEffect(() => {
    setThemeState(lsGet<Theme>(K.theme, "system", oneOf<Theme>("system", "light", "dark")));
    const l = pageLang ?? startLang();
    setLangState(l);
    const z = lsGet<string>(K.tz, "auto", isString);
    setTzSetting(isZone(z) ? z : "auto");
    const r = lsGet<string | null>(READING_KEY, null, isStringOrNull);
    if (isReading(r)) setReadingState(r);
    const h = lsGet<string | null>(HOME_KEY, null, isStringOrNull);
    if (isHomeChoice(h)) setHomeState(h);
    pwRef.current = lsGet<string>(K.pw, "", isString);
    setSeen(new Set(lsGet<string[]>(K.seen, [], isStringArray)));
    setSaved(lsGet<NewsItem[]>(K.saved, [], isNewsItems));
    // The page stays on its skeleton until the words are here, so nobody sees a flash of English.
    // A page of its own loads no part on demand, which is what brings the rest of the English words to the app (on-demand.tsx).
    Promise.all([pageLang ? restOfEnglish().catch(() => {}) : null, showLang(l)]).then(() => setReady(true));
  }, [showLang, pageLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Before the paint that has the right words: show them (set in layout.tsx).
  useLayoutEffect(() => {
    if (ready) document.documentElement.removeAttribute("data-words");
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme, ready]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    lsSet(K.theme, t);
  }, []);
  const toggleTheme = useCallback(() => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark" ||
      (!document.documentElement.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setTheme(dark ? "light" : "dark");
  }, [setTheme]);
  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    showLang(l);
    lsSet(K.lang, l);
  }, [showLang]);

  const tRef = useRef(t);
  tRef.current = t;
  const setTz = useCallback((z: string) => {
    if (!isZone(z)) return;
    setTzSetting(z);
    lsSet(K.tz, z);
  }, []);
  const setHome = useCallback((h: HomeChoice) => {
    setHomeState(h);
    lsSet(HOME_KEY, h);
  }, []);
  const setReading = useCallback((r: Reading) => {
    lsSet(READING_KEY, r);
    keepPlace(() => {
      markReading(r);
      flushSync(() => setReadingState(r));
    });
  }, []);
  const tz = useMemo(() => resolveZone(tzSetting), [tzSetting]);
  const zoneName = useCallback((z: string) => nameOfZone(t, z), [t]);
  const timeAt = useCallback(
    (at: string | number | Date, o: { tz?: string; day?: boolean; date?: boolean } = {}) => {
      const z = o.tz ?? tz;
      const locale = langInfo(lang).locale;
      return `${o.day || o.date ? dayClockIn(at, z, locale, o.date || !weekdayTells(at)) : clockIn(at, z)} ${zoneName(z)}`;
    },
    [tz, lang, zoneName],
  );
  const marketTime = useCallback(
    (at: string | number | Date, mtz: string, o: { day?: boolean; date?: boolean } = {}) => {
      const main = timeAt(at, { tz: mtz, ...o });
      if (sameClock(mtz, tz, new Date(at))) return main;
      const locale = langInfo(lang).locale;
      const mine = o.day || o.date ? dayClockIn(at, tz, locale, o.date || !weekdayTells(at)) : clockIn(at, tz);
      return `${main} · ${t("tz.yours", { time: mine })}`;
    },
    [timeAt, tz, lang, t],
  );

  const api = useCallback(async <R,>(path: string, init?: RequestInit): Promise<R> => {
    const res = (await askedInHead(path, init)) ?? await fetch(path, {
      ...init,
      // Read the saved password at call time too: a child component's first request can run
      // before this provider's mount effect has loaded it, and an empty password would 401.
      headers: { "Content-Type": "application/json", "x-app-password": encodeURIComponent(pwRef.current || lsGet<string>(K.pw, "", isString)), ...(init?.headers ?? {}) },
    });
    if (res.status === 401) {
      const body = (await res.clone().json().catch(() => ({}))) as { error?: string };
      if (body.error === "signin") {
        // Multi-user mode: this needs an account, so offer Google sign-in (not a password).
        window.dispatchEvent(new Event("ih-signin"));
        throw new Error("signin");
      }
      setNeedPassword(true);
      throw new Error("401");
    }
    const j = await res.json().catch(() => ({}));
    // "store": the server couldn't save the change (its database refused); say so in the reader's language.
    // "unread": the reader's own data could not be read, which is not "you have none" (V_51).
    if ((j as { error?: string }).error === "unread") throw new Error(tRef.current("err.record"));
    if ((j as { error?: string }).error === "store") throw new Error(tRef.current("store.unsaved"));
    if (!res.ok) throw new Error((j as { error?: string }).error ?? `HTTP ${res.status}`);
    return j as R;
  }, []);

  const setPassword = useCallback((pw: string) => {
    pwRef.current = pw.trim();
    lsSet(K.pw, pw.trim());
    setNeedPassword(false);
  }, []);
  const forgetPassword = useCallback(() => {
    pwRef.current = "";
    lsDel(K.pw);
  }, []);

  const markSeen = useCallback((ids: string[]) => {
    setSeen((prev) => {
      if (ids.every((id) => prev.has(id))) return prev;
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      const arr = [...next].slice(-MAX_SEEN);
      lsSet(K.seen, arr);
      return new Set(arr);
    });
  }, []);

  const toggleSaved = useCallback((n: NewsItem) => {
    setSaved((prev) => {
      const next = prev.some((x) => x.id === n.id) ? prev.filter((x) => x.id !== n.id) : [n, ...prev].slice(0, MAX_SAVED);
      lsSet(K.saved, next);
      return next;
    });
  }, []);
  const addSaved = useCallback(
    (more: NewsItem[]) => {
      const have = new Set(saved.map((x) => x.id));
      const next = [...saved, ...more.filter((n) => !have.has(n.id) && have.add(n.id))].slice(0, MAX_SAVED);
      if (next.length === saved.length || !lsSet(K.saved, next)) return 0;
      setSaved(next);
      return next.length - saved.length;
    },
    [saved],
  );
  const savedIds = useMemo(() => new Set(saved.map((s) => s.id)), [saved]);
  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);

  const value: Prefs = {
    ready, theme, setTheme, toggleTheme, lang, setLang, t, reading, setReading, home, setHome, tzSetting, tz, setTz, zoneName, timeAt, marketTime, needPassword, setPassword, forgetPassword, api, seen, markSeen, saved, toggleSaved, addSaved, isSaved,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}
