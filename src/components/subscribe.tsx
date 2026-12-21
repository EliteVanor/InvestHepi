"use client";

/**
 * "Subscribe" on World, US and Vietnam: that section's briefing by email at 07:00 in the reader's time
 * zone (scheduler, morning-mail.ts). Signed-out readers get the sign-in sheet (the API answers 401).
 */
import { useEffect, useState } from "react";
import { usePrefs } from "./prefs";
import { useToast } from "./toast";

type MailSection = "world" | "us" | "vn";

export function SubscribeButton({ section, on, onChange }: { section: MailSection; on: boolean; onChange: (sections: Record<MailSection, boolean>) => void }) {
  const { t, api } = usePrefs();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(on);
  useEffect(() => setShown(on), [on]);

  const toggle = async () => {
    if (busy) return;
    const next = !shown;
    setBusy(true);
    setShown(next);
    try {
      const r = await api<{ sections: Record<MailSection, boolean>; emailBlocked?: boolean }>("/api/alerts", { method: "PATCH", body: JSON.stringify({ section, on: next }) });
      onChange(r.sections);
      toast(next ? (r.emailBlocked ? t("al.emailOwn") : t("sub.done")) : t("sub.stopped"), r.emailBlocked ? "error" : "ok");
    } catch (e) {
      setShown(!next);
      const m = (e as Error).message;
      if (m !== "signin" && m !== "401") toast(m === "email" ? t("al.emailOwn") : m, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className={`pill-btn sub-btn${shown ? " active" : ""}`} aria-pressed={shown} disabled={busy} title={t("sub.hint")} onClick={toggle}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {shown ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7l8 6 8-6" /></>}
      </svg>
      {shown ? t("sub.subscribed") : t("sub.subscribe")}
    </button>
  );
}
