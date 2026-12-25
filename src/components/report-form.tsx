"use client";

/** What was wrong with a card and an optional note, sent to the owner (POST /api/report). No AI. Loaded when it is opened (V_48). */
import { useState } from "react";
import { REPORT_KINDS, type ReportKind } from "@/lib/reports-view";
import type { StoryCard } from "@/lib/stories/types";
import type { Digest } from "@/lib/types";
import { usePrefs } from "./prefs";

export function ReportForm({ card, section }: { card: StoryCard; section: Digest["section"] }) {
  const { t, api, lang } = usePrefs();
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "limit">("idle");
  if (state === "sent") return <p className="story-report-done" role="status">{t("report.thanks")}</p>;
  const send = async () => {
    if (!kind) return;
    setState("sending");
    try {
      await api("/api/report", { method: "POST", body: JSON.stringify({ section, storyId: card.id, title: card.title, kind, note, lang }) });
      setState("sent");
    } catch (e) {
      setState(/429|limit/.test(String((e as Error)?.message)) ? "limit" : "failed");
    }
  };
  return (
    <div className="story-report-form">
      <div role="group" aria-label={t("report.what")} className="segmented">
        {REPORT_KINDS.map((k) => (
          <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
            {t(`report.${k}`)}
          </button>
        ))}
      </div>
      <textarea value={note} maxLength={300} rows={2} placeholder={t("report.note")} aria-label={t("report.note")} onChange={(e) => setNote(e.target.value)} />
      <div className="story-report-row">
        <button className="btn-primary" disabled={!kind || state === "sending"} onClick={send}>
          {state === "sending" ? t("report.sending") : t("report.send")}
        </button>
        {(state === "failed" || state === "limit") && (
          <span className="bad" role="alert">
            {t(state === "limit" ? "report.limit" : "report.failed")}
          </span>
        )}
      </div>
    </div>
  );
}
