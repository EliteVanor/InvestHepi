"use client";

/** Is the market open, and for how long: beside the section's title. */
import { useEffect, useState } from "react";
import { fmtDuration, marketClock, vnMarketClock } from "@/lib/marketTime";
import { usePrefs } from "../prefs";

export function StatusPill({ market = "us" }: { market?: "us" | "vn" }) {
  const { t } = usePrefs();
  // Drawn only once the page is ready, never on the server: an empty first draw grew a line later and pushed the page down (V_58).
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const { phase, secs } = market === "vn" ? vnMarketClock(now) : marketClock(now);
  const label = phase === "break" ? t("mkt.break") : phase === "open" ? t("mkt.open") : phase === "pre" ? t("mkt.pre") : phase === "after" ? t("mkt.after") : t("mkt.closed");
  const sub = phase === "open" && market === "vn" && secs > 0 && new Date(now.getTime() + 7 * 3600_000).getUTCHours() < 12 ? t("mkt.breakIn", { t: fmtDuration(secs) }) : phase === "open" ? t("mkt.closesIn", { t: fmtDuration(secs) }) : t("mkt.opensIn", { t: fmtDuration(secs) });
  return (
    <span className="status-pill">
      <span className={`dot ${phase === "open" ? "live" : phase === "pre" ? "pre" : ""}`} />
      {/* Only a change of the phase is said out loud, never the minutes (V_43). */}
      <b role="status">{market === "vn" ? `HOSE · ${label}` : label}</b>
      <span>{sub}</span>
    </span>
  );
}
