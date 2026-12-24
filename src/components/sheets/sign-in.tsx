"use client";

import { GoogleButton } from "../account-gate";
import { usePrefs } from "../prefs";
import { Sheet } from "../primitives";

/** Shown when a visitor tries something that needs an account. */
export function SignInSheet({ onClose }: { onClose: () => void }) {
  const { t } = usePrefs();
  return (
    <Sheet title={t("auth.title")} onClose={onClose}>
      <p className="hint" style={{ marginTop: 0, fontSize: 15 }}>{t("auth.body")}</p>
      <div className="sheet-actions" style={{ justifyContent: "flex-start" }}>
        <GoogleButton label={t("auth.signin")} />
      </div>
    </Sheet>
  );
}
