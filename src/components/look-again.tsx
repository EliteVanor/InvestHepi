"use client";

/**
 * V_43: a page that Next answers with "not found" is built in the browser, and a script that React puts into a page does not run.
 * So these pages showed neither the chosen theme nor the text size nor high contrast. This runs the head script there, before the first paint.
 */
import { useLayoutEffect } from "react";

export function LookAgain() {
  useLayoutEffect(() => {
    const head = document.getElementById("look");
    if (!head || "ihLook" in window) return;
    const again = document.createElement("script");
    again.textContent = head.textContent;
    document.head.append(again);
  }, []);
  return null;
}
