/**
 * Alerts: rules, evaluation, de-duplication, bundling and email rendering.
 *
 * Two entry points:
 *  - checkPriceAlerts(): cheap, no AI. Run by the scheduler every ~15 min during US hours.
 *  - predictionAlerts(): runs after an interest set's prediction run: call changes and high-confidence calls.
 *  - afterRefresh(): runs after briefings refresh: catalyst reminders and the Sunday weekly recap.
 * The 07:00 emails (My Interests, and each section a reader subscribed to) are sent by the scheduler
 * tick at 07:00 in the reader's own time zone (morning-mail.ts); their templates live here.
 * Every alert has a de-dupe key per ET day. With the daily digest on (the default, `digest`), alerts
 * are queued (`alerts:pending`) and go out as one email a day at ALERT_DIGEST_AT (timetable.ts),
 * sent by the scheduler (`sendAlertDigest`); with it off, all alerts from one check go out as one
 * email, under a daily cap so a bad day can't flood the inbox. The morning briefing, the weekly
 * recap and the test email are never queued.
 */
import { fmtPct } from "./format";
import { currentQuotes, type CurrentQuote } from "./quote";
import { levelLabel } from "./quote-view";
import { appUrl, emailProvider, sendEmail } from "./email";
import { makeT, type MsgKey, type T } from "./i18n";
import { isLang, langInfo, type LangCode } from "./languages";
import { mailZone, zoneName } from "./zones";
import { currentUid, hasUser, OWNER, ukey } from "./context";
import { multiUser } from "./mode";
import { listUsers } from "./users";
import { CALM_STORIES } from "./reading";
import { clip, newsItemsOf } from "./stories/view";
import { inARow } from "./one-stop";
import { priceDigits, symLabel } from "./symbols";
import { delJSON, getJSON, setJSON } from "./store";
import { termsIn } from "./terms/all";
import { wordOfDay } from "./terms/daily";
import { SHARED_SECTIONS, type CalendarEvent, type Digest, type Interest, type Outlook, type Settings } from "./types";
import { dayIn, NY } from "./dates";
import type { DayView } from "./day-view";
import { nextTradingDay } from "./markets";
import { escapeHtml } from "./escape-html";
import { calTitle, calWhen } from "@/components/calendar-labels";
import { groupName, symName } from "@/components/labels";
import { isHomeId } from "./home-id";
import { DAY_WORDS } from "./old-day/words";
import { STOCK_WORDS } from "./stock/words";
import { lastWeek } from "./week/math";
import { weekPath } from "./week/path";
import { weekData, type WeekData } from "./week/read";
import { weekCalls, weekFormat, weekMoves, weekShort, weekTitle } from "./week/view";
import { WEEK_WORDS } from "./week/words";
import { dateFmt, numFmt } from "./intl";

export type PriceOp = "above" | "below" | "pct_up" | "pct_down";

export interface PriceAlert {
  id: string;
  symbol: string;
  op: PriceOp;
  value: number;
  repeat: boolean; // false = once, then disarm
  active: boolean;
  note?: string;
  createdAt: string;
  lastFiredAt?: string;
  /** A level rule (above/below) waiting because only this ETF stand-in's price is available (Q5). */
  pausedVia?: string;
}

export interface AlertSettings {
  email: string;
  enabled: boolean;
  /** The My Interests email at 07:00 in the reader's time zone (morning-mail.ts). */
  morningBriefing: boolean;
  weeklyRecap: boolean;
  /** Sections the reader subscribed to ("Subscribe" on the section): one email each at 07:00 their time. */
  sections: Record<MailSection, boolean>;
  bigMove: { enabled: boolean; pct: number };
  callChanges: boolean;
  highConfidence: { enabled: boolean; min: number };
  catalysts: boolean;
  /** true: alerts wait for one daily digest email; false: each check sends its own email. */
  digest: boolean;
  priceAlerts: PriceAlert[];
}

export type AlertKind = "price" | "move" | "call" | "confidence" | "catalyst" | "morning" | "weekly" | "test";

/** The shared sections a reader can subscribe to by email. */
export const MAIL_SECTIONS = SHARED_SECTIONS;
export type MailSection = (typeof MAIL_SECTIONS)[number];

export interface AlertEvent {
  key: string; // de-dupe key
  kind: AlertKind;
  title: string;
  detail?: string;
  symbol?: string;
  tone?: "up" | "down" | "neutral";
}

/** An alert waiting for the daily digest, with when it fired. */
export interface PendingAlert extends AlertEvent {
  at: string;
}

export interface AlertLogEntry {
  at: string;
  kind: AlertKind;
  title: string;
  ok: boolean;
  error?: string;
}

const DAILY_CAP = 20;
const LOG_SIZE = 100;
/** At most this many alerts wait for one digest (the newest are kept). */
const PENDING_MAX = 60;
/** A queued alert older than this is dropped (e.g. alerts were off, or the scheduler stopped). */
const PENDING_MAX_AGE_MS = 48 * 3600_000;

export const DEFAULT_ALERTS: AlertSettings = {
  email: "",
  enabled: false,
  morningBriefing: true,
  weeklyRecap: true,
  sections: { world: false, us: false, vn: false },
  bigMove: { enabled: true, pct: 3 },
  callChanges: true,
  highConfidence: { enabled: true, min: 75 },
  catalysts: true,
  digest: true,
  priceAlerts: [],
};

/* ------------------------------------------------------------------ store */

export async function loadAlertSettings(): Promise<AlertSettings> {
  const s = (await getJSON<Partial<AlertSettings>>(ukey("alerts:settings"))) ?? {};
  return {
    ...DEFAULT_ALERTS,
    ...s,
    email: s.email ?? process.env.ALERT_EMAIL ?? "",
    bigMove: { ...DEFAULT_ALERTS.bigMove, ...s.bigMove },
    highConfidence: { ...DEFAULT_ALERTS.highConfidence, ...s.highConfidence },
    sections: { ...DEFAULT_ALERTS.sections, ...s.sections },
    priceAlerts: s.priceAlerts ?? [],
  };
}

/**
 * Multi-user: a non-owner's alerts go only to the Google account's own address (the registry's
 * email, written when they open the app), so nobody can use the app to email strangers. The owner
 * may use any address. Old settings that don't match are kept but never sent to.
 */
export async function emailBlocked(email: string): Promise<boolean> {
  if (!email || !multiUser()) return false;
  if (!hasUser()) return true; // never fall back to the owner's rights without an account in context
  const uid = currentUid();
  if (uid === OWNER) return false;
  const rec = (await listUsers()).find((u) => u.uid === uid);
  return !rec || rec.email.trim().toLowerCase() !== email.trim().toLowerCase();
}

/** `test`: the reader asked for it just now, so there is nothing to turn off. */
async function sendToAccount(to: string, mail: { subject: string; html: string; text: string }, test = false) {
  if (await emailBlocked(to)) return { ok: false, provider: emailProvider(), error: "Alerts only go to your own account address." };
  return sendEmail({ to, ...mail, off: test || !appUrl() ? undefined : appUrl() + MAIL_OFF_PATH });
}

export async function saveAlertSettings(s: AlertSettings): Promise<void> {
  await setJSON(ukey("alerts:settings"), s);
}

export async function loadAlertLog(): Promise<AlertLogEntry[]> {
  return (await getJSON<AlertLogEntry[]>(ukey("alerts:log"))) ?? [];
}

async function appendLog(entries: AlertLogEntry[]) {
  const log = [...entries, ...(await loadAlertLog())].slice(0, LOG_SIZE);
  await setJSON(ukey("alerts:log"), log);
}

interface Ledger {
  date: string;
  keys: string[];
  count: number;
}

function etClock(now = new Date()) {
  const p = Object.fromEntries(
    dateFmt("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hour12: false })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { weekday: p.weekday as string, mins: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

async function loadPending(): Promise<PendingAlert[]> {
  return (await getJSON<PendingAlert[]>(ukey("alerts:pending"))) ?? [];
}

/**
 * Adds alerts to the digest queue. Pure, exported for tests. A big move keeps only its latest level
 * per ticker (3% then 6% shows once, at 6%), a key is never queued twice, and the queue keeps the
 * newest PENDING_MAX.
 */
export function mergePending(queue: PendingAlert[], add: PendingAlert[]): PendingAlert[] {
  let out = [...queue];
  for (const e of add) {
    if (out.some((x) => x.key === e.key)) continue;
    if (e.kind === "move") out = out.filter((x) => !(x.kind === "move" && x.symbol === e.symbol));
    out.push(e);
  }
  return out.slice(-PENDING_MAX);
}

/**
 * What a digest sent at `now` shows. Pure, exported for tests: alerts older than PENDING_MAX_AGE_MS
 * and catalyst reminders for a day that has already started in New York are dropped; the rest keep
 * the order they fired in.
 */
export function digestItems(queue: PendingAlert[], now: Date): PendingAlert[] {
  const today = dayIn(NY, now);
  return queue.filter((e) => {
    if (now.getTime() - Date.parse(e.at) > PENDING_MAX_AGE_MS) return false;
    if (e.kind === "catalyst") {
      const day = e.key.split(":")[1] ?? ""; // cat:<event date>:<title>
      const started = day < today || (day === today && etClock(now).mins >= 9 * 60 + 30);
      if (day && started) return false; // the reminder is for a day already under way
    }
    return true;
  });
}

async function loadLedger(now: Date): Promise<Ledger> {
  const today = dayIn(NY, now);
  const l = await getJSON<Ledger>(ukey("alerts:ledger"));
  return l && l.date === today ? l : { date: today, keys: [], count: 0 };
}

/* -------------------------------------------------------------- language */

/** The current user's language for emails, and the zone of every hour written in one (V_61: alerts said New York's to everybody). */
export async function mailPrefs(): Promise<{ lang: LangCode; zone: string }> {
  const s = await getJSON<Partial<Settings>>(ukey("settings"));
  return { lang: isLang(s?.briefingLanguage) ? s!.briefingLanguage! : "en", zone: mailZone(s ?? {}) };
}

/** `digits`: a currency's four (`priceDigits`): "above 1.065" must not be written as 1.06. */
const fmtPx = (n: number, digits = 2) => (n >= 1000 ? numFmt("en-US", { maximumFractionDigits: 0 }).format(n) : n.toFixed(digits));
const levelOf = (a: PriceAlert) => fmtPx(a.value, priceDigits(a.symbol, a.value));
/** The size of a move, for a sentence that says its direction ("is down 3.21%"). */
const sizeOf = (pct: number) => fmtPct(Math.abs(pct)).replace("+", "");
/** An ETF stand-in's price is never written as the symbol's level. */
const shownPx = (q: CurrentQuote) => levelLabel(q, { fmt: fmtPx });

/* --------------------------------------------------------- price checks */

/**
 * Pure evaluation of price rules against current quotes. A level rule (above/below) never compares a
 * level with an ETF stand-in's price: it is reported in `paused` instead; % rules work on any basis.
 * Exported for tests.
 */
export function evaluatePriceRules(
  settings: AlertSettings,
  quotes: CurrentQuote[],
  followed: string[],
  date: string,
  t: T,
): { events: AlertEvent[]; fired: string[]; paused: string[] } {
  const events: AlertEvent[] = [];
  const fired: string[] = [];
  const paused: string[] = [];
  const q = new Map(quotes.map((x) => [x.symbol, x]));

  for (const a of settings.priceAlerts) {
    if (!a.active) continue;
    const quote = q.get(a.symbol);
    if (!quote) continue;
    if ((a.op === "above" || a.op === "below") && quote.basis === "proxy") {
      paused.push(a.id);
      continue;
    }
    let hit = false;
    let title = "";
    if (a.op === "above" && quote.price >= a.value) {
      hit = true;
      title = t("alert.above", { symbol: symName(t, a.symbol), value: levelOf(a) });
    } else if (a.op === "below" && quote.price <= a.value) {
      hit = true;
      title = t("alert.below", { symbol: symName(t, a.symbol), value: levelOf(a) });
    } else if (a.op === "pct_up" && quote.changePct >= a.value) {
      hit = true;
      title = t("alert.pctUp", { symbol: symName(t, a.symbol), chg: sizeOf(quote.changePct) });
    } else if (a.op === "pct_down" && quote.changePct <= -Math.abs(a.value)) {
      hit = true;
      title = t("alert.pctDown", { symbol: symName(t, a.symbol), chg: sizeOf(quote.changePct) });
    }
    if (!hit) continue;
    events.push({
      key: `price:${a.id}:${a.repeat ? date : "once"}`,
      kind: "price",
      symbol: a.symbol,
      title,
      detail: `${shownPx(quote)} (${fmtPct(quote.changePct)})${a.note ? ` · ${a.note}` : ""}`,
      tone: quote.changePct >= 0 ? "up" : "down",
    });
    fired.push(a.id);
  }

  if (settings.bigMove.enabled && settings.bigMove.pct > 0) {
    for (const sym of followed) {
      const quote = q.get(sym);
      if (!quote) continue;
      const level = Math.floor(Math.abs(quote.changePct) / settings.bigMove.pct);
      if (level < 1) continue;
      // Re-alert if the move doubles (e.g. 3% then 6%), never twice at the same level.
      events.push({
        key: `move:${sym}:${date}:${quote.changePct >= 0 ? "u" : "d"}${level}`,
        kind: "move",
        symbol: sym,
        title: t("alert.move", { symbol: symName(t, sym), chg: fmtPct(quote.changePct) }),
        detail: shownPx(quote),
        tone: quote.changePct >= 0 ? "up" : "down",
      });
    }
  }
  return { events, fired, paused };
}

export async function checkPriceAlerts(interests: Interest[], now = new Date()) {
  const settings = await loadAlertSettings();
  if (!settings.enabled) return { skipped: "alerts disabled", sent: 0 };
  if (await emailBlocked(settings.email)) return { skipped: "address is not the account's", sent: 0 };
  const { lang, zone } = await mailPrefs();
  const t = makeT(lang);
  const followed = [...new Set(interests.flatMap((i) => i.tickers))];
  const symbols = [...new Set([...followed, ...settings.priceAlerts.filter((a) => a.active).map((a) => a.symbol)])];
  const quotes = await currentQuotes(symbols, { now });
  const { events, fired, paused } = evaluatePriceRules(settings, quotes, followed, dayIn(NY, now), t);
  // Mark level rules paused on an ETF stand-in (and clear the mark once a real level is back), so the
  // alerts tab can say why they wait; saved only when a mark changed.
  const viaOf = new Map(quotes.map((q) => [q.symbol, q.basis === "proxy" ? q.via : undefined]));
  let marksChanged = false;
  settings.priceAlerts = settings.priceAlerts.map((a) => {
    if (!viaOf.has(a.symbol)) return a;
    const via = paused.includes(a.id) ? viaOf.get(a.symbol) : undefined;
    if (via === a.pausedVia) return a;
    marksChanged = true;
    const next = { ...a, pausedVia: via };
    if (!via) delete next.pausedVia;
    return next;
  });

  const result = await dispatch(events, settings, lang, now, zone);
  // Disarm once-only alerts that actually went out; stamp repeating ones.
  if (result.sentKeys.length) {
    const sentIds = new Set(fired.filter((id) => result.sentKeys.some((k) => k.startsWith(`price:${id}:`))));
    settings.priceAlerts = settings.priceAlerts.map((a) =>
      sentIds.has(a.id) ? { ...a, active: a.repeat ? a.active : false, lastFiredAt: now.toISOString() } : a,
    );
    await saveAlertSettings(settings);
  } else if (marksChanged) await saveAlertSettings(settings);
  return { sent: result.sentKeys.length, checked: quotes.length, error: result.error, queued: result.queued };
}

/* ------------------------------------------------------- after refresh */

/** Pure evaluation of AI-driven alerts. Exported for tests. */
export function evaluateBriefingRules(
  settings: AlertSettings,
  next: Outlook[],
  prev: Outlook[] | undefined,
  calendar: CalendarEvent[],
  followed: string[],
  date: string,
  tomorrow: string,
  t: T,
  lang: LangCode,
): AlertEvent[] {
  const events: AlertEvent[] = [];
  const prevBy = new Map((prev ?? []).map((o) => [o.ticker, o]));
  for (const o of next) {
    const p = prevBy.get(o.ticker);
    if (settings.callChanges && p && p.action !== o.action) {
      events.push({
        key: `call:${date}:${o.ticker}:${o.action}`,
        kind: "call",
        symbol: o.ticker,
        title: t("alert.call", { symbol: symName(t, o.ticker), from: t(`act.${p.action}` as MsgKey), to: t(`act.${o.action}` as MsgKey) }),
        detail: o.actionTrigger,
        tone: ["BUY", "ADD"].includes(o.action) ? "up" : ["SELL", "TRIM", "AVOID"].includes(o.action) ? "down" : "neutral",
      });
    }
    if (settings.highConfidence.enabled && o.confidence >= settings.highConfidence.min && o.direction !== "flat") {
      events.push({
        key: `conf:${date}:${o.ticker}:${o.direction}`,
        kind: "confidence",
        symbol: o.ticker,
        title: t("alert.conf", { symbol: symName(t, o.ticker), action: t(`act.${o.action}` as MsgKey), conf: o.confidence }),
        detail: o.actionTrigger,
        tone: o.direction === "up" ? "up" : "down",
      });
    }
  }
  if (settings.catalysts) {
    for (const e of calendar) {
      if (e.date !== tomorrow) continue;
      const relevant = e.kind === "macro" ? e.importance >= 2 : !!e.ticker && followed.includes(e.ticker);
      if (!relevant) continue;
      events.push({
        key: `cat:${e.date}:${e.title}`,
        kind: "catalyst",
        symbol: e.ticker,
        // The date, not "tomorrow": on a Friday that is Monday, and in Hanoi the email is read on the day itself.
        title: `${fmtDay(e.date, lang)}: ${calTitle(t, e)}`,
        detail: e.time && calWhen(t, e.time),
        tone: "neutral",
      });
    }
  }
  return events;
}

/** The next NYSE trading day after `iso` (weekends and NYSE holidays skipped). */
export function nextWeekday(iso: string): string {
  return nextTradingDay(iso, NY);
}

/** After a prediction run of the current user's interest set: call changes and high-confidence calls. */
export async function predictionAlerts(next: Outlook[], prev: Outlook[], interests: Interest[], now = new Date()) {
  const settings = await loadAlertSettings();
  if (!settings.enabled) return { skipped: "alerts disabled" };
  const { lang, zone } = await mailPrefs();
  const t = makeT(lang);
  const date = dayIn(NY, now);
  const followed = [...new Set(interests.flatMap((i) => i.tickers))];
  const events = evaluateBriefingRules(settings, next, prev, [], followed, date, nextWeekday(date), t, lang);
  return { sent: (await dispatch(events, settings, lang, now, zone)).sentKeys.length };
}

export interface RefreshContext {
  interests: Interest[];
  /** The latest predictions of the user's interest set (the morning email's calls). */
  calls?: Outlook[];
  digests: Partial<Record<"interests" | "world" | "us", Digest | null>>;
  prevInterests?: Digest | null;
  calendar: CalendarEvent[];
}

export async function afterRefresh(ctx: RefreshContext, now = new Date()) {
  const settings = await loadAlertSettings();
  if (!settings.enabled) return { skipped: "alerts disabled" };
  if (await emailBlocked(settings.email)) return { skipped: "address is not the account's" };
  const { lang, zone } = await mailPrefs();
  const t = makeT(lang);
  const date = dayIn(NY, now);
  const { weekday, mins } = etClock(now);
  const followed = [...new Set(ctx.interests.flatMap((i) => i.tickers))];
  const out: Record<string, unknown> = {};

  const interests = ctx.digests.interests;
  if (interests && interests.provider !== "rules" && mins >= 16 * 60) {
    // Catalyst reminders go out in the evening for the next session (call alerts follow prediction runs).
    const events = evaluateBriefingRules(settings, [], undefined, ctx.calendar, followed, date, nextWeekday(date), t, lang);
    out.alerts = (await dispatch(events, settings, lang, now, zone)).sentKeys.length;
  }

  // The week in short: Sunday evening ET.
  if (settings.weeklyRecap && weekday === "Sun" && mins >= 17 * 60) {
    const key = `weekly:${date}`;
    const ledger = await loadLedger(now);
    if (!ledger.keys.includes(key)) {
      const prefs = await getJSON<Settings>(ukey("settings"));
      const week = await weekData(lastWeek(dayIn("UTC", now)), lang, now, isHomeId(prefs?.home) ? prefs.home : undefined);
      const mail = renderWeekly(week, t, lang, prefs?.reading === "calm");
      out.weekly = await sendTracked(settings, key, "weekly", mail.subject, mail, now);
    }
  }
  return out;
}

/* -------------------------------------------------------------- dispatch */

async function dispatch(events: AlertEvent[], settings: AlertSettings, lang: LangCode, now: Date, zone: string): Promise<{ sentKeys: string[]; error?: string; queued?: boolean }> {
  const ledger = await loadLedger(now);
  const fresh = events.filter((e, i) => !ledger.keys.includes(e.key) && events.findIndex((x) => x.key === e.key) === i);
  if (settings.digest) {
    // Daily digest: queue now, send once a day (sendAlertDigest). Queued counts as handled, so a
    // once-only price rule disarms and the same alert isn't queued again today.
    if (!fresh.length) return { sentKeys: [] as string[] };
    const at = now.toISOString();
    await setJSON(ukey("alerts:pending"), mergePending(await loadPending(), fresh.map((e) => ({ ...e, at }))));
    ledger.keys.push(...fresh.map((e) => e.key));
    await setJSON(ukey("alerts:ledger"), ledger);
    return { sentKeys: fresh.map((e) => e.key), queued: true };
  }
  const room = Math.max(0, DAILY_CAP - ledger.count);
  const batch = fresh.slice(0, room);
  if (!batch.length) return { sentKeys: [] as string[] };

  const t = makeT(lang);
  const mail = renderAlerts(batch, t, lang, now, zone);
  const res = await sendToAccount(settings.email, mail);
  await appendLog(batch.map((e) => ({ at: now.toISOString(), kind: e.kind, title: e.title, ok: res.ok, error: res.error })));
  if (!res.ok) return { sentKeys: [] as string[], error: res.error };
  ledger.keys.push(...batch.map((e) => e.key));
  ledger.count += 1;
  await setJSON(ukey("alerts:ledger"), ledger);
  return { sentKeys: batch.map((e) => e.key) };
}

export async function sendTracked(settings: AlertSettings, key: string, kind: AlertKind, title: string, mail: { subject: string; html: string; text: string }, now: Date) {
  const res = await sendToAccount(settings.email, mail);
  await appendLog([{ at: now.toISOString(), kind, title, ok: res.ok, error: res.error }]);
  if (res.ok) {
    const ledger = await loadLedger(now);
    ledger.keys.push(key);
    ledger.count += 1;
    await setJSON(ukey("alerts:ledger"), ledger);
  }
  return res.ok ? "sent" : res.error;
}

/**
 * The daily digest for the current user: one email with every queued alert, then the queue is
 * cleared. Run by the scheduler once a day (ALERT_DIGEST_AT). Alerts switched off, or an address
 * that isn't the account's: the queue is dropped, nothing is sent. A failed send keeps the queue
 * for the scheduler's retry.
 */
export async function sendAlertDigest(now = new Date()): Promise<{ sent?: number; skipped?: string; error?: string }> {
  const queue = await loadPending();
  if (!queue.length) return { skipped: "nothing queued" };
  const settings = await loadAlertSettings();
  if (!settings.enabled || (await emailBlocked(settings.email))) {
    await delJSON(ukey("alerts:pending"));
    return { skipped: settings.enabled ? "address is not the account's" : "alerts disabled" };
  }
  const items = digestItems(queue, now);
  if (!items.length) {
    await delJSON(ukey("alerts:pending"));
    return { skipped: "nothing current" };
  }
  const { lang, zone } = await mailPrefs();
  const mail = renderDigest(items, makeT(lang), lang, now, zone);
  const res = await sendToAccount(settings.email, mail);
  await appendLog(items.map((e) => ({ at: now.toISOString(), kind: e.kind, title: e.title, ok: res.ok, error: res.error })));
  if (!res.ok) return { error: res.error ?? "send failed" };
  await delJSON(ukey("alerts:pending"));
  const ledger = await loadLedger(now);
  ledger.count += 1;
  await setJSON(ukey("alerts:ledger"), ledger);
  return { sent: items.length };
}

export async function sendTestEmail(to: string) {
  const { lang } = await mailPrefs();
  const t = makeT(lang);
  const html = shell({
    lang,
    preheader: t("mail.testBody"),
    title: t("mail.testTitle"),
    body: `<p style="margin:0 0 12px;font-size:16px;line-height:1.5">${escapeHtml(t("mail.testBody"))}</p>
      <p style="margin:0;font-size:14px;color:#6e6e73">${escapeHtml(t("mail.provider", { p: emailProvider() }))}</p>`,
    t,
    why: null,
  });
  const res = await sendToAccount(to, { subject: t("mail.testTitle"), html, text: plain([t("mail.testBody")], t, { why: null }) }, true);
  await appendLog([{ at: new Date().toISOString(), kind: "test", title: t("mail.testTitle"), ok: res.ok, error: res.error }]);
  return res;
}

/* ------------------------------------------------------------- templates */

/** Dark enough on white (4.5 to 1); mail apps with a dark theme get the light versions from the classes in shell(). */
const TONE = { up: "#1d7131", down: "#c90014", neutral: "#b83000" } as const;
const ACTION_TONE: Record<string, keyof typeof TONE> = { BUY: "up", ADD: "up", HOLD: "neutral", WAIT: "neutral", TRIM: "down", SELL: "down", AVOID: "down" };

/** Where a reader turns an email off: the app opens Settings at Alerts (`useMailLink`). */
export const MAIL_OFF_PATH = "/#alerts";
interface MailFrame {
  /** Where the button leads, when not to the front page. */
  to?: { path: string; label: string };
  /** Why this email came and how to stop it; by default the line of the alerts. `null`: a test, the reader asked for it just now. */
  why?: string | null;
}

/** The end of the text version: the button's address, then the reason with the address where the email is turned off. */
function plain(lines: string[], t: T, { to, why = t("mail.footer") }: MailFrame = {}): string {
  const url = appUrl();
  return [...lines, ...(url ? ["", `${to?.label ?? t("mail.open")}: ${url}${to?.path ?? ""}`] : []), ...(why ? ["", why, ...(url ? [url + MAIL_OFF_PATH] : [])] : [])].join("\n").replace(/\n{3,}/g, "\n\n");
}

/** The reason, with its word for Alerts as a link to where the email is turned off. */
function reason(why: string, t: T): string {
  const url = appUrl();
  const at = why.lastIndexOf(t("set.alerts"));
  if (!url || at < 0) return escapeHtml(why);
  const end = at + t("set.alerts").length;
  return `${escapeHtml(why.slice(0, at))}<a href="${escapeHtml(url + MAIL_OFF_PATH)}" class="mu" style="color:#6e6e73;text-decoration:underline">${escapeHtml(why.slice(at, end))}</a>${escapeHtml(why.slice(end))}`;
}

function shell({ lang, preheader, title, body, t, to, why = t("mail.footer") }: { lang: LangCode; preheader: string; title: string; body: string; t: T } & MailFrame): string {
  const url = appUrl();
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(title)}</title>
<style>@media (prefers-color-scheme: dark){.bg{background:#000!important}.card{background:#1c1c1e!important}.tx{color:#f5f5f7!important}.ln{color:#4da3ff!important}.mu{color:#a1a1a6!important}.hr{border-color:#38383a!important}.up{color:#30d158!important}.down{color:#ff7870!important}.neutral{color:#ffb340!important}}</style></head>
<body class="bg" style="margin:0;padding:0;background:#f5f5f7;-webkit-font-smoothing:antialiased">
<span style="display:none!important;opacity:0;max-height:0;overflow:hidden">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="bg" style="background:#f5f5f7"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 6px 14px;font:600 15px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" class="tx">
<span style="display:inline-block;width:18px;height:18px;border-radius:5px;background:linear-gradient(135deg,#0a84ff,#5e5ce6,#bf5af2);vertical-align:-3px;margin-right:8px"></span>InvestHepi</td></tr>
<tr><td class="card" style="background:#ffffff;border-radius:20px;padding:28px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1d1d1f">
<div class="tx" style="font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;margin:0 0 16px">${escapeHtml(title)}</div>
${body}
${url ? `<div style="margin-top:24px"><a href="${escapeHtml(url + (to?.path ?? ""))}" style="display:inline-block;background:#0071e3;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:11px 20px;border-radius:999px">${escapeHtml(to?.label ?? t("mail.open"))}</a></div>` : ""}
</td></tr>
<tr><td class="mu" style="padding:16px 8px;font:12px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#6e6e73;text-align:center">${why ? `${reason(why, t)}<br>` : ""}${escapeHtml(t("foot.disclaimer"))}</td></tr>
</table></td></tr></table></body></html>`;
}

const row = (left: string, right = "", tone?: keyof typeof TONE) =>
  `<tr><td class="tx hr" style="padding:11px 0;border-top:1px solid #e5e5ea;font-size:15px;line-height:1.4">${left}</td><td class="hr ${tone ?? "mu"}" style="padding:11px 0 11px 12px;border-top:1px solid #e5e5ea;text-align:right;white-space:nowrap;font-weight:600;font-size:14px;color:${tone ? TONE[tone] : "#6e6e73"}">${right}</td></tr>`;

const section = (label: string, inner: string) =>
  `<div class="mu" style="margin:22px 0 6px;font-size:12px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#6e6e73">${escapeHtml(label)}</div>${inner}`;

const fmtDay = (iso: string, lang: LangCode) =>
  dateFmt(langInfo(lang).locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
/** A date ahead: what, and under it when. Beside each other a phone broke the name into one word a line. */
const dated = (what: string, when: string) => row(`${escapeHtml(what)}<br><span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(when)}</span>`);

const table = (rows: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>`;

export function renderAlerts(events: AlertEvent[], t: T, lang: LangCode, now: Date, zone: string = NY) {
  const subject = events.length === 1 ? events[0].title : t("mail.alertsSubject", { n: events.length, first: events[0].title });
  const rows = events
    .map((e) => row(`<b style="font-weight:600">${escapeHtml(e.title)}</b>${e.detail ? `<br><span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(e.detail)}</span>` : ""}`, "", e.tone))
    .join("");
  const time = `${dateFmt(langInfo(lang).locale, { hour: "numeric", minute: "2-digit", timeZone: zone }).format(now)} ${zoneName(t, zone)}`;
  const html = shell({ lang, preheader: events.map((e) => e.title).join(" · "), title: t("mail.alertsTitle"), t, body: `<div class="mu" style="color:#6e6e73;font-size:14px;margin:-8px 0 8px">${escapeHtml(time)}</div>${table(rows)}` });
  const text = plain([time, "", ...events.map((e) => `• ${e.title}${e.detail ? ` (${e.detail})` : ""}`)], t);
  return { subject, html, text };
}

const DIGEST_ORDER: AlertKind[] = ["price", "move", "call", "confidence", "catalyst"];
const DIGEST_LABEL: Partial<Record<AlertKind, MsgKey>> = { price: "al.price", move: "al.bigMove", call: "al.calls", confidence: "al.conf", catalyst: "al.catalysts" };

/** The daily digest: the day's alerts grouped by kind, each with the time it fired (in `zone`). */
export function renderDigest(queued: PendingAlert[], t: T, lang: LangCode, now: Date, zone: string = NY) {
  const items = [...queued].sort((a, b) => a.at.localeCompare(b.at)); // in the order they fired
  const locale = langInfo(lang).locale;
  const clock = dateFmt(locale, { hour: "numeric", minute: "2-digit", timeZone: zone });
  const dateStr = dateFmt(locale, { weekday: "long", month: "long", day: "numeric", timeZone: zone }).format(now);
  const groups = DIGEST_ORDER.map((k) => ({ k, list: items.filter((e) => e.kind === k) })).filter((g) => g.list.length);
  const body =
    `<div class="mu" style="color:#6e6e73;font-size:14px;margin:-8px 0 8px">${escapeHtml(`${dateStr} · ${zoneName(t, zone)}`)}</div>` +
    groups
      .map((g) =>
        section(
          t(DIGEST_LABEL[g.k]!),
          table(g.list.map((e) => row(`<b style="font-weight:600">${escapeHtml(e.title)}</b>${e.detail ? `<br><span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(e.detail)}</span>` : ""}`, escapeHtml(clock.format(new Date(e.at))))).join("")),
        ),
      )
      .join("");
  const first = items[0].title;
  const subject = t("mail.digestSubject", { n: items.length, first: clip(first, 70) });
  const html = shell({ lang, preheader: items.map((e) => e.title).join(" · "), title: t("mail.digestTitle"), t, body });
  const text = plain([`${dateStr} · ${zoneName(t, zone)}`, ...groups.flatMap((g) => ["", t(DIGEST_LABEL[g.k]!), ...g.list.map((e) => `• ${clock.format(new Date(e.at))} ${e.title}${e.detail ? ` (${e.detail})` : ""}`)])], t);
  return { subject, html, text };
}

/** What a 07:00 briefing email shows besides its briefing. */
/** One followed story that went on since the reader last saw it. */
export interface FollowedLine {
  title: string;
  line: string;
  path: string;
}
const followedBox = (list: FollowedLine[] | undefined, t: T) =>
  list?.length
    ? section(
        t("follow.heading"),
        table(list.map((f) => row(`<b style="font-weight:600">${appUrl() ? `<a href="${escapeHtml(appUrl() + f.path)}" class="ln" style="color:#0066cc;text-decoration:none">${escapeHtml(f.title)}</a>` : escapeHtml(f.title)}</b><br><span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(f.line)}</span>`)).join("")),
      ) + `<div style="height:18px"></div>`
    : "";
const followedText = (list: FollowedLine[] | undefined, t: T) => (list?.length ? [t("follow.heading"), ...list.flatMap((f) => [`• ${f.title}. ${f.line}`, ...(appUrl() ? [`  ${appUrl()}${f.path}`] : [])]), ""] : []);

interface BriefingMailOpts {
  /** The short form (lib/reading.ts). */
  calm?: boolean;
  title: string;
  subject: string;
  calls?: Outlook[];
  /** Other sections' headlines (My Interests shows World and US). */
  others?: Digest[];
  calendar?: CalendarEvent[];
  /** The section's numbers of the day (V_35). */
  day?: DayView | null;
  /** V_47: what is new in the stories this reader follows; it comes first. */
  followed?: FollowedLine[];
  /** Why this email came, when not for the alerts (section subscriptions). */
  why?: string;
}

/** A briefing as an email: big picture, calls, scenario, movers, stories, other sections, calendar. Dates in `zone`. */
function briefingMail(d: Digest, o: BriefingMailOpts, t: T, lang: LangCode, now: Date, zone: string) {
  if (o.calm) return calmMail(d, o, t, lang, now, zone);
  const a = d.analysis;
  const dateStr = dateFmt(langInfo(lang).locale, { weekday: "long", month: "long", day: "numeric", timeZone: zone }).format(now);
  const summary = `<ul style="margin:0;padding:0 0 0 18px">${a.summary.map((s) => `<li class="tx" style="margin:0 0 8px;font-size:15px;line-height:1.5">${escapeHtml(s)}</li>`).join("")}</ul>`;
  const calls = table(
    (o.calls ?? [])
      .map((c) =>
        row(
          `<b style="font-weight:600">${escapeHtml(groupName(t, c.interest))}</b> <span class="mu" style="color:#6e6e73">${escapeHtml(nameBeside(t, c))} · ${c.confidence}%</span><br><span style="font-size:14px">${escapeHtml(c.actionTrigger)}</span>`,
          escapeHtml(t(`act.${c.action}` as MsgKey)),
          ACTION_TONE[c.action],
        ),
      )
      .join(""),
  );
  const movers = a.movers?.length ? section(t("movers.title"), table(a.movers.map((m) => row(`<b style="font-weight:600">${escapeHtml(symLabel(m.ticker))}</b> <span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(m.why)}</span>`, fmtPct(m.changePct), m.changePct >= 0 ? "up" : "down")).join(""))) : "";
  const items = newsItemsOf(d).slice(0, 3);
  const events = items.length ? section(t(d.stories?.length ? "story.heading" : "events.title"), table(items.map((e) => row(`<b style="font-weight:600">${escapeHtml(e.title)}</b><br><span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(e.why)}</span>`)).join(""))) : "";
  const others = (o.others ?? []).map((x) => row(`<span class="mu" style="color:#6e6e73;font-size:13px">${escapeHtml(t(`sec.${x.section}` as MsgKey))}</span><br>${escapeHtml(x.analysis.headline)}`)).join("");
  const sc = a.scenarios?.[0];
  const scenarios = sc
    ? section(`${t("scen.title")}: ${sc.catalyst} · ${sc.when}`, table(sc.cases.map((c) => row(`<b style="font-weight:600">${escapeHtml(c.label)}</b> <span class="mu" style="color:#6e6e73;font-size:14px">${escapeHtml(c.reaction)}</span><br><span style="font-size:14px">${escapeHtml(c.action)}</span>`, `${c.probability}%`)).join("")))
    : "";
  const mood = d.gauge ? ` · ${escapeHtml(t("mood.title"))} ${d.gauge.score}/100 (${escapeHtml(t(`mood.${d.gauge.label}` as MsgKey))})` : "";
  const cal = (o.calendar ?? []).slice(0, 5).map((e) => ({ what: calTitle(t, e), when: [fmtDay(e.date, lang), e.time && calWhen(t, e.time)].filter(Boolean).join(" · ") }));
  const id = wordOfDay(dayIn(zone, now), [a.headline, ...a.summary, ...items.flatMap((e) => [e.title, e.why])], d.language ?? "en");
  const word = termsIn(lang).terms[id];
  const site = appUrl();
  const wordBox = section(
    t("mail.word"),
    `<div class="tx" style="font-size:15px;line-height:1.5"><b style="font-weight:600">${escapeHtml(word.name)}</b>. ${escapeHtml(word.plain)}</div><div class="mu" style="margin-top:6px;font-size:14px;line-height:1.5;color:#6e6e73">${escapeHtml(t("concept.example"))}: ${escapeHtml(word.example)}</div>${site ? `<div style="margin-top:8px;font-size:14px"><a href="${escapeHtml(`${site}/learn?lang=${lang}`)}" class="ln" style="color:#0066cc;text-decoration:none">${escapeHtml(t("mail.wordMore"))} ›</a></div>` : ""}`,
  );
  // Label and value on one line, the sentence under them at full width: phones squeeze a second column.
  const day = o.day
    ? section(
        o.day.title,
        o.day.lines
          .map(
            (l) =>
              `<div class="hr" style="padding:10px 0;border-bottom:1px solid #e5e5ea">${table(`<tr><td class="tx" style="font-size:15px;font-weight:600">${escapeHtml(l.label)}</td><td align="right" class="tx" style="font-size:15px;font-weight:600">${escapeHtml([l.value, l.unit].filter(Boolean).join(" "))}</td></tr>`)}<div class="tx" style="margin-top:3px;font-size:14px;line-height:1.5">${escapeHtml(inARow(l.text))}</div><div class="mu" style="margin-top:2px;color:#6e6e73;font-size:12px">${escapeHtml([l.day, l.source].filter(Boolean).join(" · "))}</div></div>`,
          )
          .join(""),
      )
    : "";
  const body = `<div class="mu" style="color:#6e6e73;font-size:14px;margin:-8px 0 14px">${escapeHtml(dateStr)} · ${escapeHtml(t(`mood.${a.mood}` as MsgKey))}${mood}</div>
${followedBox(o.followed, t)}<div class="tx" style="font-size:18px;line-height:1.4;font-weight:600;margin:0 0 14px">${escapeHtml(a.headline)}</div>
${summary}${day}${o.calls?.length ? section(t("pred.title"), calls) : ""}${scenarios}${movers}${events}${others ? section(t("mail.worldUs"), table(others)) : ""}${cal.length ? section(t("cal.title"), table(cal.map((e) => dated(e.what, e.when)).join(""))) : ""}${wordBox}`;
  const text = plain([...followedText(o.followed, t), a.headline, "", ...a.summary.map((s) => `• ${s}`), "", ...(o.day ? [o.day.title, ...o.day.lines.map((l) => `• ${l.label}${l.value ? ` ${l.value}` : ""}: ${inARow(l.text)} (${[l.day, l.source].filter(Boolean).join(", ")})`), ""] : []), ...(o.calls ?? []).map((c) => `${groupName(t, c.interest)} (${nameBeside(t, c)}): ${t(`act.${c.action}` as MsgKey)} ${c.confidence}%: ${c.actionTrigger}`), "", ...(items.length ? [t(d.stories?.length ? "story.heading" : "events.title"), ...items.map((e) => `• ${e.title}. ${e.why}`), ""] : []), ...(cal.length ? [t("cal.title"), ...cal.map((e) => `• ${e.when}: ${e.what}`), ""] : []), `${t("mail.word")}: ${word.name}. ${word.plain}`], t, { why: o.why });
  return { subject: o.subject, html: shell({ lang, preheader: a.summary[0] ?? a.headline, title: o.title, body, t, why: o.why }), text };
}

/** The same email for a reader who chose Calm (V_37): the big picture and three stories, then the end. No prices, calls, mood or dates ahead. */
function calmMail(d: Digest, o: BriefingMailOpts, t: T, lang: LangCode, now: Date, zone: string) {
  const a = d.analysis;
  const date = dateFmt(langInfo(lang).locale, { weekday: "long", month: "long", day: "numeric", timeZone: zone }).format(now);
  const items = newsItemsOf(d).slice(0, CALM_STORIES);
  const small = (s: string) => `<div class="mu" style="margin-top:14px;font-size:13px;line-height:1.5;color:#6e6e73">${escapeHtml(s)}</div>`;
  const body = `<div class="mu" style="color:#6e6e73;font-size:14px;margin:-8px 0 14px">${escapeHtml(date)}</div>
${followedBox(o.followed, t)}<div class="tx" style="font-size:18px;line-height:1.4;font-weight:600;margin:0 0 14px">${escapeHtml(a.headline)}</div>
${a.summary.map((s) => `<p class="tx" style="margin:0 0 8px;font-size:15px;line-height:1.5">${escapeHtml(s)}</p>`).join("")}
${items.map((e) => `<div class="hr" style="padding:12px 0;border-top:1px solid #e5e5ea"><div class="tx" style="font-size:16px;font-weight:600;line-height:1.4">${escapeHtml(e.title)}</div><div class="tx" style="margin-top:4px;font-size:15px;line-height:1.5">${escapeHtml(e.why)}</div></div>`).join("")}
<div class="tx" style="margin-top:18px;font-size:15px;font-weight:600">${escapeHtml(t("calm.end"))}</div>${small(t("mail.calmWhy"))}`;
  const text = plain([...followedText(o.followed, t), a.headline, "", ...a.summary, "", ...items.flatMap((e) => [e.title, e.why, ""]), t("calm.end"), "", t("mail.calmWhy")], t, { why: o.why });
  return { subject: o.subject, html: shell({ lang, preheader: a.summary[0] ?? a.headline, title: o.title, body, t, why: o.why }), text };
}

/** Beside a call's name: its market when it has another name, and for how long the call is. One market has a call for the day and one for the week. */
const nameBeside = (t: T, c: Outlook) => [groupName(t, c.interest) === symName(t, c.ticker) ? "" : symName(t, c.ticker), t(c.horizon === "today" ? "calls.today" : "calls.thisWeek")].filter(Boolean).join(" · ");

/** The My Interests email at 07:00 (with World and US headlines and the calendar). */
export function renderMorning(ctx: RefreshContext, t: T, lang: LangCode, now: Date, zone: string = NY, calm = false, followed: FollowedLine[] = []) {
  const d = ctx.digests.interests!;
  const others = (["world", "us"] as const).map((s) => ctx.digests[s]).filter((x): x is Digest => !!x);
  return briefingMail(d, { title: t("mail.morningTitle"), subject: t("mail.morningSubject", { headline: clip(d.analysis.headline, 90) }), calls: ctx.calls, others, calendar: ctx.calendar, calm, followed }, t, lang, now, zone);
}

/** A subscribed section's email at 07:00: that section's briefing and its predictions. */
export function renderSectionMail(sectionId: MailSection, d: Digest, calls: Outlook[], t: T, lang: LangCode, now: Date, zone: string = NY, day: DayView | null = null, calm = false, followed: FollowedLine[] = []) {
  const name = t(`sec.${sectionId}` as MsgKey);
  return briefingMail(
    d,
    { title: t("mail.sectionTitle", { section: name }), subject: t("mail.sectionSubject", { section: name, headline: clip(d.analysis.headline, 80) }), calls, day, calm, followed, why: t("mail.sectionWhy", { section: name }) },
    t, lang, now, zone,
  );
}

/** The Sunday email: the week's page (`/week`) in short, in the same sentences. Calm readers get no calls. Pure. */
export function renderWeekly(d: WeekData, t: T, lang: LangCode, calm = false) {
  const w = WEEK_WORDS[lang];
  const f = weekFormat(lang);
  const title = weekTitle(d.monday, lang);
  const short = weekShort(d, lang);
  const p = (x: string) => `<p class="tx" style="margin:0 0 12px;font-size:16px;line-height:1.5">${escapeHtml(x)}</p>`;
  const small = (x: string) => `<div class="mu" style="margin:6px 0 10px;font-size:13px;line-height:1.5;color:#6e6e73">${escapeHtml(x)}</div>`;
  const name = (s: string) => t(`sec.${s}` as MsgKey);
  // Two parts that say the same: the opening lines, or without them the story of each section that went on longest.
  const told = d.lines.length ? d.lines.map((s) => ({ head: name(s.section), lines: s.lines })) : d.stories.map((s) => ({ head: name(s.section), lines: [`${s.list[0].title}: ${s.list[0].line}`] }));
  const moves = weekMoves(d, lang);
  // Said, not left out; without the page's "try again in a minute".
  const lost = d.moves.length ? "" : w.noNumbers.match(/^.*?[.。]/)![0];
  const calls = calm ? [] : weekCalls(d, lang);
  const ahead = d.ahead.days.flatMap((x) => x.events.map((e) => ({ title: calTitle(t, e), when: f.day(x.date) }))).slice(0, 8);
  const planned = `${DAY_WORDS[lang].planned}: ${f.range(d.ahead.from, d.ahead.to)}`;
  const body = `${short.map(p).join("")}${told.length && d.lines.length ? small(w.byAi) : ""}${told.map((s) => section(s.head, s.lines.map(p).join(""))).join("")}${
    section(w.numbers, `${lost ? p(lost) : ""}${table(moves.map((m) => row(escapeHtml(m))).join(""))}`)
  }${calls.length ? section(w.calls, calls.map(p).join("") + small(STOCK_WORDS[lang].callsNote)) : ""}${ahead.length ? section(planned, table(ahead.map((e) => dated(e.title, e.when)).join(""))) : ""}${section(w.end, "")}`;
  const to = { path: weekPath(lang, d.monday), label: w.read };
  const text = plain([title, "", ...short, ...(d.lines.length ? ["", w.byAi] : []), ...told.flatMap((s) => ["", s.head, ...s.lines.map((l) => `• ${l}`)]), "", w.numbers, ...(lost ? [lost] : []), ...moves, ...(calls.length ? ["", w.calls, ...calls] : []), ...(ahead.length ? ["", planned, ...ahead.map((e) => `${e.when}: ${e.title}`)] : []), "", w.end], t, { to });
  return { subject: title, html: shell({ lang, preheader: short[0] ?? title, title, body, t, to }), text };
}
