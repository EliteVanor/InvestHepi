"use client";

import type { Differ as Said } from "@/lib/stories/differ";
import { DifferList } from "./differ-list";
import { usePrefs } from "./prefs";

/** On the app's cards: the list in the reader's words, or nothing. */
export function Differ({ said }: { said?: Said }) {
  const { t, lang } = usePrefs();
  return said ? <DifferList said={said} lang={lang} title={t("differ.title")} note={t("differ.note")} /> : null;
}
