"use client";

/** V_37: "How much do you want to read?" Calm, Quick or Full (lib/reading.ts). */
import { useState } from "react";
import { READINGS, READING_KEY, type Reading } from "@/lib/reading";
import { isStringOrNull } from "@/lib/ls-shape";
import { useAccount } from "./account";
import { IconX } from "./Icons";
import { lsGet } from "./ls";
import { usePrefs } from "./prefs";
import { useSavedStories } from "./saved";
import { useToast } from "./toast";

/** `line`: the short form under the title, with what a choice does said once it is made. */
export function ReadingPicker({ line = false }: { line?: boolean }) {
  const { t, reading, setReading, api } = usePrefs();
  const acc = useAccount();
  const toast = useToast();
  const pick = (r: Reading) => {
    setReading(r);
    if (line) toast(t(`read.${r}Is`));
    if (acc.mode !== "multi" || acc.user) api("/api/settings", { method: "PUT", body: JSON.stringify({ reading: r }) }).catch(() => {});
  };
  return (
    <>
      <div className="segmented" role="group" aria-label={t("read.ask")}>
        {READINGS.map((r) => (
          <button key={r} aria-pressed={reading === r} onClick={() => pick(r)}>
            {t(`read.${r}`)}
          </button>
        ))}
      </div>
      {!line && <p className="hint">{t(`read.${reading}Is`)}</p>}
    </>
  );
}

/** Under the title until the reader has chosen once; it stays for that visit, so they can try all three. */
export function ReadingLine() {
  const { t, reading, setReading } = usePrefs();
  const [show, setShow] = useState(() => lsGet<string | null>(READING_KEY, null, isStringOrNull) === null);
  if (!show) return null;
  return (
    <div className="read-line">
      <ReadingPicker line />
      <button
        className="icon-btn"
        aria-label={`${t("set.close")}: ${t("read.ask")}`}
        onClick={() => {
          setReading(reading); // keeps what is on screen as the choice
          setShow(false);
        }}
      >
        <IconX />
      </button>
    </div>
  );
}

/** At the end of the page, always; with the way to the stories kept on this device. */
export function ReadingFoot({ onSaved }: { onSaved: () => void }) {
  const { t } = usePrefs();
  const { saved } = useSavedStories();
  return (
    <section className="read-foot" data-place="picker" aria-labelledby="read-h">
      <h2 id="read-h">{t("read.ask")}</h2>
      <ReadingPicker />
      <button className="meta-link" onClick={onSaved}>
        {t("save.open")} {saved.length > 0 && `(${saved.length}) `}›
      </button>
    </section>
  );
}
