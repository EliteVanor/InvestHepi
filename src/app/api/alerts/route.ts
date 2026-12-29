import { gate } from "@/lib/users";
import { z } from "zod";
import { DEFAULT_ALERTS, MAIL_SECTIONS, emailBlocked, loadAlertLog, loadAlertSettings, saveAlertSettings } from "@/lib/alerts";
import { syncMailSub } from "@/lib/morning-mail";
import { emailProvider } from "@/lib/email";
import { multiUser } from "@/lib/mode";

export const dynamic = "force-dynamic";

const PriceAlert = z.object({
  id: z.string().min(1).max(40),
  symbol: z.string().regex(/^[A-Za-z0-9.^=\-]{1,12}$/).transform((s) => s.toUpperCase()),
  op: z.enum(["above", "below", "pct_up", "pct_down"]),
  value: z.number().positive().max(1e7),
  repeat: z.boolean(),
  active: z.boolean(),
  note: z.string().max(120).optional(),
  createdAt: z.string().max(40),
  lastFiredAt: z.string().max(40).optional(),
  pausedVia: z.string().max(12).optional(),
});

const Settings = z.object({
  email: z.union([z.literal(""), z.string().max(254).email()]),
  enabled: z.boolean(),
  morningBriefing: z.boolean(),
  weeklyRecap: z.boolean(),
  bigMove: z.object({ enabled: z.boolean(), pct: z.number().min(0.5).max(50) }),
  callChanges: z.boolean(),
  highConfidence: z.object({ enabled: z.boolean(), min: z.number().min(50).max(99) }),
  catalysts: z.boolean(),
  /** Optional so a page from before the digest (no such field) keeps the saved choice. */
  digest: z.boolean().optional(),
  /** Optional so a page from before section subscriptions keeps the saved choice. */
  sections: z.object({ world: z.boolean(), us: z.boolean(), vn: z.boolean() }).optional(),
  priceAlerts: z.array(PriceAlert).max(50),
});

export async function GET(req: Request) {
  return gate(req, { user: true, own: true }, async () => {
    const [settings, log] = await Promise.all([loadAlertSettings(), loadAlertLog()]);
    // emailBlocked: the saved address isn't this account's, so nothing is sent to it (the tab says so).
    return Response.json({ settings, log: log.slice(0, 30), provider: emailProvider(), defaults: DEFAULT_ALERTS, emailBlocked: await emailBlocked(settings.email) });
  });
}

export async function PUT(req: Request) {
  return gate(req, { user: true, saves: true }, async (user) => {
    const parsed = Settings.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "invalid" }, { status: 400 });
    // Multi-user: a non-owner can only use their own Google address (or none). The owner may use any.
    if (multiUser() && user && !user.admin && parsed.data.email && parsed.data.email.toLowerCase() !== (user.email ?? "").toLowerCase()) {
      return Response.json({ error: "email" }, { status: 400 });
    }
    const saved = await loadAlertSettings();
    const settings = { ...parsed.data, digest: parsed.data.digest ?? saved.digest, sections: parsed.data.sections ?? saved.sections };
    await saveAlertSettings(settings);
    await syncMailSub();
    return Response.json({ settings, emailBlocked: await emailBlocked(parsed.data.email) });
  });
}

const Subscribe = z.object({ section: z.enum(MAIL_SECTIONS), on: z.boolean() });

/**
 * The "Subscribe" button on World, US and Vietnam: that section's briefing by email at 07:00 in the
 * reader's time zone. Subscribing fills in the account's own address when none is saved.
 */
export async function PATCH(req: Request) {
  return gate(req, { user: true, saves: true }, async (user) => {
    const parsed = Subscribe.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
    const cur = await loadAlertSettings();
    const email = cur.email || (parsed.data.on ? (user?.email ?? "") : "");
    if (parsed.data.on && !email) return Response.json({ error: "email" }, { status: 400 });
    const settings = { ...cur, email, sections: { ...cur.sections, [parsed.data.section]: parsed.data.on } };
    await saveAlertSettings(settings);
    await syncMailSub();
    return Response.json({ sections: settings.sections, emailBlocked: await emailBlocked(settings.email) });
  });
}
