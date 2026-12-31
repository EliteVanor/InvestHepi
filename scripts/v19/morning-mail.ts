/**
 * V_29 07:00 emails (owner, Dec 21 2026): the My Interests email goes out at 07:00 in the reader's own
 * time zone (it used to wait for a refresh between 7:30 and 9:30 New York, which is evening in Hanoi),
 * and World, US and Vietnam have a "Subscribe" button: that section's briefing, one email each, at
 * 07:00 the reader's time. Covers: the reader's zone (chosen, the device's for "auto", else by
 * language), when an email is due (weekdays 07:00-10:00 local, once a day, retries, summer time), the
 * holiday rule per section, the routes (subscribe fills the account's address, signed-out 401, bad
 * body 400, a page without `sections` keeps them, the device zone), the list the tick reads, end to
 * end sends in Hanoi, London and New York, a blocked address, a failed send retried, and the old
 * refresh path sending nothing. No network. `npx tsx scripts/v19/morning-mail.ts`
 */
import assert from "node:assert/strict";
import { promises as fs } from "fs";
import { pinClock } from "../clock";

pinClock("2026-11-16T15:00:00Z");
process.env.VERCEL = "1";
process.env.AUTH_SECRET = "test-secret";
process.env.AUTH_GOOGLE_ID = "gid";
process.env.AUTH_GOOGLE_SECRET = "gsecret";
process.env.OWNER_EMAIL = "owner@example.com";
process.env.RESEND_API_KEY = "re_test";
process.env.APP_URL = "https://invest.example.app";
delete process.env.SMTP_URL;
delete process.env.APP_PASSWORD;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.GEMINI_API_KEY;
delete process.env.GROQ_API_KEY;

const sent: { to: string[]; subject: string; html: string; text: string }[] = [];
let resendFails = false;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("api.resend.com")) {
    if (resendFails) return new Response(JSON.stringify({ message: "boom" }), { status: 500 });
    sent.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify({ id: `em_${sent.length}` }), { status: 200 });
  }
  return new Response("not mocked", { status: 404 });
}) as typeof fetch;

const digest = (section: string, language: string, headline: string) => ({
  section, language, generatedAt: "2026-11-16T21:20:00Z", provider: "gemini:x", news: [], quotes: [], feedErrors: [],
  analysis: { headline, mood: "mixed", summary: [`${headline} line 2`, `${headline} line 3`], events: [], outlook: [], watchNext: [], movers: [] },
});

(async () => {
  await fs.rm(process.env.STORE_DIR || "/tmp/invest-helper", { recursive: true, force: true });
  const M = await import("../../src/lib/morning-mail");
  const Z = await import("../../src/lib/zones");
  const A = await import("../../src/lib/alerts");
  const TT = await import("../../src/lib/timetable");
  const U = await import("../../src/lib/users");
  const { withUser, OWNER } = await import("../../src/lib/context");
  const { getJSON, setJSON } = await import("../../src/lib/store");
  const alertsRoute = await import("../../src/app/api/alerts/route");
  const settingsRoute = await import("../../src/app/api/settings/route");
  const at = (iso: string) => new Date(iso);

  /* ---------------- the reader's zone */
  assert.equal(TT.MORNING_MAIL_AT, "07:00");
  assert.equal(Z.mailZone({ timeZone: "Asia/Tokyo", deviceZone: "Europe/London", briefingLanguage: "vi" }), "Asia/Tokyo", "a chosen zone wins");
  assert.equal(Z.mailZone({ timeZone: "auto", deviceZone: "Europe/London", briefingLanguage: "vi" }), "Europe/London", "auto: the device's zone");
  assert.equal(Z.mailZone({ timeZone: "auto", briefingLanguage: "vi" }), "Asia/Ho_Chi_Minh", "auto, device unknown, Vietnamese: Hanoi");
  assert.equal(Z.mailZone({ briefingLanguage: "en" }), "America/New_York", "auto, device unknown, other languages: New York");
  assert.equal(Z.mailZone({ timeZone: "auto", deviceZone: "Not/AZone", briefingLanguage: "en" }), "America/New_York", "a bad device zone is ignored");

  /* ---------------- when an email is due */
  const HN = "Asia/Ho_Chi_Minh";
  const NYZ = "America/New_York";
  assert.equal(M.mailDue(HN, undefined, at("2026-11-16T23:59:00Z")), null, "06:59 Hanoi: not yet");
  assert.equal(M.mailDue(HN, undefined, at("2026-11-17T00:00:00Z")), "2026-11-17", "07:00 Hanoi Tuesday: due, dated Hanoi's day");
  assert.equal(M.mailDue(HN, undefined, at("2026-11-17T02:59:00Z")), "2026-11-17", "09:59: still due (a late tick)");
  assert.equal(M.mailDue(HN, undefined, at("2026-11-17T03:00:00Z")), null, "10:00: the day is skipped, no mail at noon");
  assert.equal(M.mailDue(HN, undefined, at("2026-11-21T00:05:00Z")), null, "Saturday: none");
  assert.equal(M.mailDue(HN, undefined, at("2026-11-23T00:05:00Z")), "2026-11-23", "Monday 07:05 Hanoi (Sunday evening UTC): due");
  const ok = { day: "2026-11-17", ok: true, tries: 1, at: "2026-11-17T00:05:00Z" };
  assert.equal(M.mailDue(HN, ok, at("2026-11-17T00:20:00Z")), null, "once a day");
  assert.equal(M.mailDue(HN, ok, at("2026-11-18T00:05:00Z")), "2026-11-18", "the next day");
  const failed = { day: "2026-11-17", ok: false, tries: 1, at: "2026-11-17T00:05:00Z" };
  assert.equal(M.mailDue(HN, failed, at("2026-11-17T00:10:00Z")), null, "a failed send waits 10 min");
  assert.equal(M.mailDue(HN, failed, at("2026-11-17T00:20:00Z")), "2026-11-17", "then is tried again");
  assert.equal(M.mailDue(HN, { ...failed, tries: M.MAIL_TRIES }, at("2026-11-17T01:00:00Z")), null, "at most 4 tries");
  assert.equal(M.mailDue(NYZ, undefined, at("2026-11-16T11:59:00Z")), null, "New York winter: 06:59 EST");
  assert.equal(M.mailDue(NYZ, undefined, at("2026-11-16T12:00:00Z")), "2026-11-16", "07:00 EST = 12:00 UTC");
  assert.equal(M.mailDue(NYZ, undefined, at("2026-07-06T11:00:00Z")), "2026-07-06", "summer: 07:00 EDT = 11:00 UTC");
  assert.equal(M.mailDue(NYZ, undefined, at("2026-07-06T10:59:00Z")), null, "summer: not at 06:59 EDT");

  /* ---------------- holidays */
  assert.equal(M.holidayZone("us"), NYZ);
  assert.equal(M.holidayZone("vn"), HN);
  assert.equal(M.holidayZone("world"), null, "World spans many exchanges: no holiday skip");
  assert.equal(M.holidayZone("interests", "FPT.VN"), HN, "My Interests follows its benchmark's exchange");
  assert.equal(M.holidayZone("interests", "NVDA"), NYZ);

  /* ---------------- the routes */
  U.setSessionResolver(async (req) => {
    const who = req.headers.get("x-who");
    return who ? { user: { email: who, name: who.split("@")[0] } } : null;
  });
  const call = (route: { PATCH?: (r: Request) => Promise<Response>; PUT?: (r: Request) => Promise<Response> }, method: "PATCH" | "PUT", who: string | null, body: unknown) =>
    route[method]!(new Request("http://localhost/api/x", { method, headers: { "content-type": "application/json", ...(who ? { "x-who": who } : {}) }, body: JSON.stringify(body) }));

  // Readers are in the account registry once they open the app (/api/me), which is what emailBlocked checks.
  for (const e of ["a@example.com", "b@example.com", "c@example.com"]) await U.touchUser({ uid: U.uidFor(e), email: e, admin: false });
  const anon = await call(alertsRoute, "PATCH", null, { section: "us", on: true });
  assert.equal(anon.status, 401, "signed out: sign in first");
  assert.equal((await anon.json()).error, "signin");
  assert.equal((await call(alertsRoute, "PATCH", "a@example.com", { section: "moon", on: true })).status, 400, "unknown section: 400");

  // Reader A: subscribes to US, picks New York.
  const ra = await call(alertsRoute, "PATCH", "a@example.com", { section: "us", on: true });
  assert.equal(ra.status, 200);
  assert.deepEqual((await ra.json()).sections, { world: false, us: true, vn: false });
  assert.equal((await call(settingsRoute, "PUT", "a@example.com", { timeZone: "America/New_York" })).status, 200);
  const uidA = U.uidFor("a@example.com");
  assert.equal((await withUser(uidA, () => A.loadAlertSettings())).email, "a@example.com", "subscribing fills in the account's own address");
  // Reader B: subscribes to Vietnam, zone "auto", the device reports London.
  await call(alertsRoute, "PATCH", "b@example.com", { section: "vn", on: true });
  assert.equal((await call(settingsRoute, "PUT", "b@example.com", { deviceZone: "Europe/London" })).status, 200);
  assert.equal((await call(settingsRoute, "PUT", "b@example.com", { deviceZone: "auto" })).status, 400, "the device zone is a real zone");
  const uidB = U.uidFor("b@example.com");
  // Reader C: World on, but the saved address isn't the account's (never sent to).
  await call(alertsRoute, "PATCH", "c@example.com", { section: "world", on: true });
  const uidC = U.uidFor("c@example.com");
  await withUser(uidC, async () => {
    await A.saveAlertSettings({ ...(await A.loadAlertSettings()), email: "someone-else@example.com" });
    await M.syncMailSub();
  });
  // The owner: My Interests email on, Vietnamese, zone auto (device unknown) → Hanoi.
  await withUser(OWNER, async () => {
    await A.saveAlertSettings({ ...A.DEFAULT_ALERTS, enabled: true, email: "owner@example.com" });
    await setJSON("settings", { briefingLanguage: "vi", timeZone: "auto" });
    await M.syncMailSub();
  });
  // A page from before subscriptions (no `sections` in its PUT) keeps them.
  const full = await withUser(uidA, () => A.loadAlertSettings());
  const { sections: _drop, ...noSections } = full;
  void _drop;
  assert.equal((await call(alertsRoute, "PUT", "a@example.com", noSections)).status, 200);
  assert.equal((await withUser(uidA, () => A.loadAlertSettings())).sections.us, true, "a PUT without sections keeps them");

  const subs = (await getJSON<Record<string, { zone: string; kinds: string[] }>>(M.SUBS_KEY))!;
  assert.deepEqual(subs[uidA], { zone: NYZ, kinds: ["us"] }, "A: US at 07:00 New York (alerts off: no My Interests email)");
  assert.deepEqual(subs[uidB], { zone: "Europe/London", kinds: ["vn"] }, "B: Vietnam at 07:00 London (the device's zone)");
  assert.deepEqual(subs[OWNER], { zone: HN, kinds: ["interests"] }, "owner: My Interests at 07:00 Hanoi");

  /* ---------------- end to end */
  await setJSON("digest:interests", digest("interests", "en", "Chips lead"));
  await setJSON("digest:world:en", digest("world", "en", "World calm"));
  await setJSON("digest:us:en", digest("us", "en", "Fed holds"));
  await setJSON("digest:vn:en", digest("vn", "vi", "VN-Index tăng"));

  assert.deepEqual(await M.runMorningMail(at("2026-11-16T23:30:00Z")), { sent: 0, failed: 0 }, "06:30 Hanoi: nothing");
  assert.equal(sent.length, 0);

  let r = await M.runMorningMail(at("2026-11-17T00:05:00Z")); // 07:05 Hanoi, 00:05 London, 19:05 New York
  assert.equal(r.sent, 1);
  assert.equal(sent.length, 1, "only the owner (Hanoi) at 07:05 Hanoi");
  assert.equal(sent[0].to[0], "owner@example.com");
  assert.ok(sent[0].subject.startsWith("Bản tin: Chips lead"), `Vietnamese labels (${sent[0].subject})`);
  assert.ok(sent[0].html.includes("Fed holds") && sent[0].html.includes("World calm"), "My Interests email keeps World and US headlines");
  r = await M.runMorningMail(at("2026-11-17T00:20:00Z"));
  assert.equal(sent.length, 1, "chained ticks don't send twice");

  await M.runMorningMail(at("2026-11-17T07:05:00Z")); // 07:05 London
  assert.equal(sent.length, 2, "B at 07:05 London");
  assert.equal(sent[1].to[0], "b@example.com");
  assert.ok(sent[1].subject.startsWith("Vietnam: VN-Index tăng"), sent[1].subject);
  for (const [m, label] of [[sent[0], "Từ của hôm nay"], [sent[1], "Word of the day"]] as const) assert.ok(m.html.includes(label) && new RegExp(`${label}: .+\\. .+`).test(m.text), "every 07:00 email explains one word (V_34)");
  assert.ok(sent[1].text.includes("Word of the day: VN-Index."), "one that this briefing uses");
  assert.ok(sent[1].html.includes("You get this because you subscribed to Vietnam"), "says why it came and how to stop");

  r = await M.runMorningMail(at("2026-11-17T12:05:00Z")); // 07:05 New York
  assert.equal(sent.length, 3, "A at 07:05 New York; C's address is not the account's, never sent");
  assert.equal(sent[2].to[0], "a@example.com");
  assert.ok(sent[2].subject.startsWith("US: Fed holds"), sent[2].subject);
  assert.equal(sent.filter((m) => m.to[0] === "someone-else@example.com").length, 0);
  const sentMap = (await getJSON<Record<string, Record<string, { note?: string }>>>(M.SENT_KEY))!;
  assert.equal(sentMap[uidC].world.note, "address is not the account's", "C settled for the day, not retried");

  // A failed send is retried at a later tick, once 10 min have passed.
  resendFails = true;
  r = await M.runMorningMail(at("2026-11-18T00:05:00Z"));
  assert.deepEqual(r, { sent: 0, failed: 1 });
  resendFails = false;
  await M.runMorningMail(at("2026-11-18T00:10:00Z"));
  assert.equal(sent.length, 3, "not retried within 10 min");
  await M.runMorningMail(at("2026-11-18T00:20:00Z"));
  assert.equal(sent.length, 4, "retried and sent");
  assert.equal(sent[3].to[0], "owner@example.com");

  // A tick after 10:00 skips the day.
  await M.runMorningMail(at("2026-11-19T03:05:00Z")); // 10:05 Hanoi Thursday
  assert.equal(sent.length, 4, "no email after 10:00 local");

  // US holiday: Thanksgiving, Thursday Nov 26 2026 (NYSE closed): no US email.
  await M.runMorningMail(at("2026-11-26T12:05:00Z"));
  assert.equal(sent.filter((m) => m.to[0] === "a@example.com").length, 1, "no US email on a NYSE holiday");
  assert.equal((await getJSON<Record<string, Record<string, { note?: string }>>>(M.SENT_KEY))![uidA].us.note, "holiday");

  // Unsubscribing takes the reader off the list.
  await call(alertsRoute, "PATCH", "a@example.com", { section: "us", on: false });
  assert.equal((await getJSON<Record<string, unknown>>(M.SUBS_KEY))![uidA], undefined, "A unsubscribed: off the list");
  await M.runMorningMail(at("2026-11-27T12:05:00Z"));
  assert.equal(sent.filter((m) => m.to[0] === "a@example.com").length, 1, "and gets nothing");
  assert.equal((await getJSON<Record<string, unknown>>(M.SENT_KEY))![uidA], undefined, "dropped from the record too");

  // No list yet (first run after the deploy): built once from everyone seen in the last 30 days.
  const { delJSON } = await import("../../src/lib/store");
  await delJSON(M.SUBS_KEY);
  await M.runMorningMail(at("2026-11-27T13:00:00Z"));
  assert.ok((await getJSON<Record<string, unknown>>(M.SUBS_KEY))![OWNER], "the owner's entry is rebuilt");

  // A refresh no longer sends the morning email (the old 7:30-9:30 New York path).
  const before = sent.length;
  await withUser(OWNER, () => A.afterRefresh({ interests: [], digests: { interests: digest("interests", "en", "x") as never }, calendar: [] }, at("2026-11-30T13:10:00Z")));
  assert.equal(sent.length, before, "afterRefresh sends no morning email");

  console.log("MORNING MAIL OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
