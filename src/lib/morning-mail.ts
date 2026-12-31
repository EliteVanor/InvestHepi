/**
 * The 07:00 emails: the My Interests briefing (`morningBriefing`) and each section a reader subscribed
 * to (`sections`, the "Subscribe" button on World, US and Vietnam), one email each, at 07:00 in the
 * reader's own time zone on weekdays (MORNING_MAIL_AT in timetable.ts). Sent by the scheduler tick, no AI.
 *
 * Redis: the tick reads two keys in its first MGET, `mail:subs` (who gets what, in which zone, written
 * when a reader saves alerts or settings) and `mail:sent` (what went out today, written by the tick
 * only), so a tick with nothing due costs nothing more. A reader's zone: the chosen one; for "auto",
 * the device's zone the page reports (`deviceZone`); before the page has reported it, Hanoi for
 * Vietnamese readers and New York for everyone else.
 */
import { type FollowedLine, MAIL_SECTIONS, emailBlocked, loadAlertSettings, renderMorning, renderSectionMail, sendTracked, type MailSection } from "./alerts";
import { loadDigest } from "./briefings";
import { getCalendar } from "./calendar";
import { currentUid, withUser } from "./context";
import { dayView, homeView } from "./day-view";
import { isHomeId } from "./home-id";
import { isHoliday } from "./holidays";
import { makeT } from "./i18n";
import { isLang } from "./languages";
import { loadInterests, loadSettings, withHoldings } from "./interests";
import { calendarKey, prevWeekday, zonedToUtc } from "./markets";
import { loadHoldings } from "./portfolio";
import { callsOf, loadPredictions } from "./predictions";
import { isFollows, LAST_STEPS } from "./follows";
import type { LinkSection } from "./stories/link";
import { threadSteps } from "./stories/page";
import { getJSON, setJSON } from "./store";
import { MORNING_MAIL_AT, MORNING_MAIL_UNTIL } from "./timetable";
import type { Settings } from "./types";
import { activeUsers } from "./users";
import { isZone } from "./zones";
import { HANOI, minsOf, NY } from "./dates";
import { dateFmt } from "./intl";

export type MailKind = "interests" | MailSection;

/** One reader's 07:00 emails: the zone they go out in and which ones. */
export interface MailSub {
  zone: string;
  kinds: MailKind[];
}

/** What went out (or was settled) for one reader and kind: the reader's local date, tries, and the result. */
export interface MailSent {
  day: string;
  ok: boolean;
  tries: number;
  at: string;
  note?: string;
}

export const SUBS_KEY = "mail:subs";
export const SENT_KEY = "mail:sent";
/** A failed send is tried again at a later tick, this many times in all, while the window is open. */
export const MAIL_TRIES = 4;
const RETRY_GAP_MS = 10 * 60_000;


/** The zone a reader's 07:00 is in: chosen zone, else the device's (reported by the page), else by language. */
export function mailZone(s: Partial<Settings>): string {
  if (s.timeZone && s.timeZone !== "auto" && isZone(s.timeZone)) return s.timeZone;
  if (s.deviceZone && s.deviceZone !== "auto" && isZone(s.deviceZone)) return s.deviceZone;
  return s.briefingLanguage === "vi" ? HANOI : NY;
}

/** Local date, weekday (0 = Sunday) and minute of the day in `zone`. */
export function localClock(zone: string, now: Date): { date: string; weekday: number; mins: number } {
  const p = Object.fromEntries(
    dateFmt("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { date: `${p.year}-${p.month}-${p.day}`, weekday, mins: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

/**
 * Pure: the reader's local date when this kind is due now, else null. Due on a weekday between
 * MORNING_MAIL_AT and MORNING_MAIL_UNTIL in the reader's zone, once per local date; a failed send is
 * due again after RETRY_GAP_MS, up to MAIL_TRIES tries.
 */
export function mailDue(zone: string, sent: MailSent | undefined, now: Date): string | null {
  const c = localClock(zone, now);
  if (c.weekday === 0 || c.weekday === 6) return null;
  if (c.mins < minsOf(MORNING_MAIL_AT) || c.mins >= minsOf(MORNING_MAIL_UNTIL)) return null;
  if (!sent || sent.day !== c.date) return c.date;
  if (sent.ok || sent.tries >= MAIL_TRIES) return null;
  return now.getTime() - Date.parse(sent.at) >= RETRY_GAP_MS ? c.date : null;
}

/** The exchange whose holidays skip a kind's email (World spans many: none). */
export function holidayZone(kind: MailKind, benchmark?: string): string | null {
  if (kind === "us") return NY;
  if (kind === "vn") return HANOI;
  if (kind === "interests") return benchmark ? calendarKey(benchmark) : NY;
  return null;
}

/** The current user's entry, from their alert settings and settings (null: no 07:00 email). */
async function subFor(): Promise<MailSub | null> {
  const [a, s] = await Promise.all([loadAlertSettings(), loadSettings()]);
  if (!a.email) return null;
  const kinds: MailKind[] = [...(a.enabled && a.morningBriefing ? (["interests"] as const) : []), ...MAIL_SECTIONS.filter((k) => a.sections[k])];
  return kinds.length ? { zone: mailZone(s), kinds } : null;
}

/** Writes the current user's entry in `mail:subs` (after they save alerts or settings). */
export async function syncMailSub(): Promise<void> {
  const uid = currentUid();
  const subs = await loadSubs();
  const sub = await subFor();
  const cur = subs[uid];
  if (JSON.stringify(cur ?? null) === JSON.stringify(sub)) return;
  if (sub) subs[uid] = sub;
  else delete subs[uid];
  await setJSON(SUBS_KEY, subs);
}

async function loadSubs(): Promise<Record<string, MailSub>> {
  return (await getJSON<Record<string, MailSub>>(SUBS_KEY)) ?? (await buildSubs());
}

/** First run (no `mail:subs` yet): the list built once from everyone seen in the last 30 days. */
async function buildSubs(now = new Date()): Promise<Record<string, MailSub>> {
  const subs: Record<string, MailSub> = {};
  for (const uid of await activeUsers(30, now)) {
    const sub = await withUser(uid, subFor).catch(() => null);
    if (sub) subs[uid] = sub;
  }
  await setJSON(SUBS_KEY, subs);
  return subs;
}

/** 07:00 of the morning before `date` that had this email: weekends and the days it is skipped for are none (V_57: after Tet, eight days). */
export const mailBefore = (date: string, zone: string, hz: string | null) => zonedToUtc(prevWeekday(date, hz ?? undefined), minsOf(MORNING_MAIL_AT), zone);

/** What a story did since the email before, newest first, unless the reader has seen it on the page. */
async function followedNews(follows: unknown, sections: LinkSection[], lang: string, now: Date, before: Date): Promise<FollowedLine[]> {
  if (!isFollows(follows)) return [];
  const since = before.toISOString();
  const found = await Promise.all(
    follows.filter((f) => sections.includes(f.section)).map(async (f) => {
      const step = (await threadSteps(f.section, f.id, lang, LAST_STEPS, now.getTime()).catch(() => null))?.at(-1);
      return step && step.at > f.seen && step.at > since ? [step] : [];
    }),
  );
  return found.flat().sort((a, b) => b.at.localeCompare(a.at)).map(({ title, line, href }) => ({ title, line, path: href }));
}

/** Sends one kind for the current user (or settles it: holiday, nothing to send, address blocked). */
async function sendOne(kind: MailKind, zone: string, date: string, now: Date): Promise<{ ok: boolean; note?: string }> {
  const settings = await loadAlertSettings();
  const wanted = kind === "interests" ? settings.enabled && settings.morningBriefing : settings.sections[kind];
  if (!settings.email || !wanted) return { ok: true, note: "off" };
  if (await emailBlocked(settings.email)) return { ok: true, note: "address is not the account's" };
  // One read for the language and the way of reading (calm: the short form).
  const { briefingLanguage, reading, home, follows } = await loadSettings();
  const lang = isLang(briefingLanguage) ? briefingLanguage : "en";
  const calm = reading === "calm";
  const t = makeT(lang);
  if (kind === "interests") {
    const interests = await loadInterests();
    const hz = holidayZone(kind, interests[0]?.tickers[0]);
    if (hz && isHoliday(hz, date)) return { ok: true, note: "holiday" };
    const [mine, world, us, held, preds] = await Promise.all([
      loadDigest("interests", undefined, lang),
      loadDigest("world", undefined, lang),
      loadDigest("us", undefined, lang),
      loadHoldings().catch(() => []),
      loadPredictions("interests", lang).catch(() => []),
    ]);
    if (!mine) return { ok: true, note: "no briefing" };
    const cal = await getCalendar(withHoldings(interests, held.map((h) => h.symbol))).catch(() => ({ events: [] }));
    const mail = renderMorning({ interests, calls: callsOf(preds), digests: { interests: mine, world, us }, calendar: cal.events }, t, lang, now, zone, calm, await followedNews(follows, MAIL_SECTIONS.filter((s) => !settings.sections[s]), lang, now, mailBefore(date, zone, hz)));
    const res = await sendTracked(settings, `morning:${date}`, "morning", mail.subject, mail, now);
    return res === "sent" ? { ok: true } : { ok: false, note: res };
  }
  const hz = holidayZone(kind);
  if (hz && isHoliday(hz, date)) return { ok: true, note: "holiday" };
  const [d, preds] = await Promise.all([loadDigest(kind, undefined, lang), loadPredictions(kind, lang).catch(() => [])]);
  if (!d) return { ok: true, note: "no briefing" };
  // World starts with the market the reader chose; a guess is not used here, since an email has no way to correct it.
  const numbers = calm ? null : kind === "world" ? (isHomeId(home) ? await homeView(home, t, lang, now) : null) : await dayView(kind, t, lang);
  const mail = renderSectionMail(kind, d, callsOf(preds), t, lang, now, zone, numbers, calm, await followedNews(follows, [kind], lang, now, mailBefore(date, zone, hz)));
  const res = await sendTracked(settings, `section:${kind}:${date}`, "morning", mail.subject, mail, now);
  return res === "sent" ? { ok: true } : { ok: false, note: res };
}

/**
 * The tick's 07:00 pass: every reader and kind that is due gets its email. Each result is recorded
 * in `mail:sent` (one write for the pass), so chained ticks never send twice. Returns emails sent.
 */
export async function runMorningMail(now = new Date()): Promise<{ sent: number; failed: number }> {
  const subs = await loadSubs();
  const sentMap = (await getJSON<Record<string, Partial<Record<MailKind, MailSent>>>>(SENT_KEY)) ?? {};
  const due = Object.entries(subs).flatMap(([uid, sub]) =>
    sub.kinds.flatMap((kind) => {
      const date = mailDue(sub.zone, sentMap[uid]?.[kind], now);
      return date ? [{ uid, kind, zone: sub.zone, date }] : [];
    }),
  );
  if (!due.length) return { sent: 0, failed: 0 };
  let sent = 0;
  let failed = 0;
  for (const { uid, kind, zone, date } of due) {
    const res = await withUser(uid, () => sendOne(kind, zone, date, now)).catch((e) => ({ ok: false, note: (e as Error).message.slice(0, 120) }));
    const prev = sentMap[uid]?.[kind];
    const tries = prev && prev.day === date ? prev.tries + 1 : 1;
    sentMap[uid] = { ...sentMap[uid], [kind]: { day: date, ok: res.ok, tries, at: now.toISOString(), ...(res.note ? { note: res.note } : {}) } };
    if (res.ok && !res.note) sent++;
    if (!res.ok) failed++;
  }
  // Readers who left the list are dropped from the record.
  for (const uid of Object.keys(sentMap)) if (!subs[uid]) delete sentMap[uid];
  await setJSON(SENT_KEY, sentMap);
  return { sent, failed };
}
