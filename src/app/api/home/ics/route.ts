import { authorized, unauthorized } from "@/lib/auth";
import { appUrl } from "@/lib/app-url";
import { isHomeId } from "@/lib/home-id";
import { HOME_MARKETS, marketName } from "@/lib/home-markets";
import { makeT } from "@/lib/i18n";
import { icsFile } from "@/lib/ics";
import { isLang, type LangCode } from "@/lib/languages";
import { closingDays } from "@/lib/market-breaks";
import { localNow } from "@/lib/markets";

export const dynamic = "force-dynamic";

/** GET /api/home/ics?market=jp&lang=ja → the exchange's closing days and early closes as a calendar file, as far as its calendar is known. No outside request. */
export async function GET(req: Request) {
  if (!authorized(req)) return unauthorized();
  const p = new URL(req.url).searchParams;
  const market = p.get("market");
  if (!isHomeId(market)) return Response.json({ error: "bad request" }, { status: 400 });
  const lang = (isLang(p.get("lang")) ? p.get("lang") : "en") as LangCode;
  const t = makeT(lang);
  const name = marketName(market, lang);
  const { tz } = HOME_MARKETS[market];
  const now = new Date();
  const days = closingDays(tz, localNow(now, tz).date);
  const by = new Map(days.map((d) => [d.date, d]));
  const body = icsFile(
    days.map((d) => ({ date: d.date, kind: "macro" as const, title: `exchange ${market}`, importance: 1 as const })),
    {
      title: (e) => (by.get(e.date)!.at ? t("home.icsEarly", { time: by.get(e.date)!.at!, market: name }) : t("home.icsClosed", { market: name })),
      when: (e) => (by.get(e.date)!.provisional ? t("cal.expected") : ""),
      url: appUrl() ?? undefined,
      now,
    },
  );
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="investhepi-${market}.ics"`, "Cache-Control": "private, no-store" } });
}
