import { spareAllowed } from "@/lib/spare";
import { role } from "@/lib/auth";
import { emailProvider } from "@/lib/email";
import { providerChain } from "@/lib/llm";
import { usageReport } from "@/lib/llm/models";
import { multiUser } from "@/lib/mode";
import { currentInterestSet } from "@/lib/interests";
import { scheduleReport } from "@/lib/scheduler";
import { getMany, redisToday, storeDown, storeKind } from "@/lib/store";
import { SHARED_SECTIONS } from "@/lib/types";
import { holidayGaps } from "@/lib/holidays";
import { recentReports } from "@/lib/reports";
import { gate, listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

/** Setup checklist for the Settings → Status panel. Never returns secret values. */
export async function GET(req: Request) {
  return gate(req, {}, async (user) => {
    const { lang, hash } = await currentInterestSet();
    // One MGET (one billed command) for the four "last refresh" marks.
    const marks = await getMany<unknown>([`ib:${hash}:last`, ...SHARED_SECTIONS.map((s) => `digest:${s}:${lang}:last`)]);
    const last: Record<string, unknown> = { interests: marks[0] };
    SHARED_SECTIONS.forEach((s, i) => (last[s] = marks[i + 1]));
    const multi = multiUser();
    // Opt-in (a few store reads): slot states and the last tick, no secrets. Public on purpose so
    // anyone can check the schedule is running without signing in.
    const schedule = new URL(req.url).searchParams.get("schedule") ? await scheduleReport() : undefined;
    return Response.json({
      role: multi ? (user ? "owner" : "viewer") : role(req),
      mode: multi ? "multi" : "single",
      users: multi && user?.admin ? (await listUsers()).length : undefined,
      providers: providerChain().map((p) => p.id),
      store: storeKind,
      // Redis refusing (since when, why): readers get live headlines and rule-based copy until it answers.
      storeDown: storeDown()?.since ?? null, // the cause goes to the server log only
      // The owner's switch for briefings while it refuses (lib/spare.ts).
      briefingsWithoutDatabase: spareAllowed(),
      finnhub: Boolean(process.env.FINNHUB_API_KEY),
      password: multi || Boolean(process.env.APP_PASSWORD),
      cronSecret: Boolean(process.env.CRON_SECRET),
      email: emailProvider(),
      lastRefresh: last,
      schedule,
      // Exchange holiday tables missing for the year ahead (from Dec 1: next year), e.g. ["NYSE 2028"]; empty when fine.
      holidayGaps: holidayGaps(Date.now()),
      // Admin only: today's AI use per model against its free allowance.
      aiUsage: user?.admin || (!multi && role(req) === "owner") ? await usageReport() : undefined,
      // Admin only: today's Redis commands (every instance's meter), the pace for the day and the target.
      redis: user?.admin || (!multi && role(req) === "owner") ? await redisToday() : undefined,
      // Readers' "Report a problem" notes, last 7 days (one MGET), for the owner only.
      reports: user?.admin || (!multi && role(req) === "owner") ? (await recentReports(7)).slice(0, 30) : undefined,
    });
  });
}
