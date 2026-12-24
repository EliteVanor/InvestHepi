"use client";

/** "New to investing?" for a first visit (rules in lib/guide/new-here.ts): one line, gone once used or closed. */
import { useLayoutEffect, useState } from "react";
import { newHere, NEW_HERE_DONE } from "@/lib/guide/new-here";
import { isStringOrNull } from "@/lib/ls-shape";
import { IconX } from "./Icons";
import { lsGet, lsSet } from "./ls";
import { usePrefs } from "./prefs";

const KEY = "ih-new";
/** Written while reading, never by just opening the page (like ih-tab): a device that has one was here before. */
const READ_KEYS = ["ih-stories", "ih-seen", "ih-lessons"];

export function NewHere() {
  const { t, lang } = usePrefs();
  const [show, setShow] = useState(false);
  useLayoutEffect(() => {
    let before = false;
    try {
      before = READ_KEYS.some((k) => localStorage.getItem(k) !== null);
    } catch {
      return; // nothing can be kept here: it would come back at every visit
    }
    const r = newHere(lsGet<string | null>(KEY, null, isStringOrNull), before, Date.now());
    lsSet(KEY, r.keep);
    setShow(r.show);
  }, []);
  if (!show) return null;
  const done = () => {
    lsSet(KEY, NEW_HERE_DONE);
    setShow(false);
  };
  return (
    <p className="new-here">
      <a href={`/start?lang=${lang}`} onClick={() => lsSet(KEY, NEW_HERE_DONE)}>
        {t("new.here")} ›
      </a>
      <button className="icon-btn" onClick={done} aria-label={`${t("set.close")}: ${t("new.here")}`}>
        <IconX />
      </button>
    </p>
  );
}
