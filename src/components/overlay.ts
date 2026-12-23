"use client";

/*
 * Overlays on phones. iOS sizes `vh` with the browser bars hidden, so a sheet capped at 92vh is taller
 * than the visible screen when Safari's or Brave's bars are showing, and its top (title, close button)
 * slides above the screen. While any overlay is open we publish the real visible height as
 * --app-h (visualViewport, which also shrinks for the on-screen keyboard; CSS falls back to dvh/vh),
 * and lock the page behind it the way iOS respects (body fixed at the current scroll position;
 * `overflow: hidden` alone doesn't stop iOS from scrolling the page).
 */
/** V_41: what the reader last had the focus on. A button that switches itself off while it works loses the focus before its box opens. */
let lastFocus: HTMLElement | null = null;
if (typeof document !== "undefined") document.addEventListener("focusin", (e) => (lastFocus = e.target as HTMLElement));
/** Where the focus goes back to when the box that opens now is closed. */
export const cameFrom = () => (document.activeElement && document.activeElement !== document.body ? (document.activeElement as HTMLElement) : lastFocus);

let overlays = 0;
let savedY = 0;
let stopVV: (() => void) | null = null;

function trackViewport() {
  const root = document.documentElement;
  const vv = window.visualViewport;
  const set = () => {
    root.style.setProperty("--app-h", `${Math.round(vv ? vv.height : window.innerHeight)}px`);
    root.style.setProperty("--app-top", `${Math.round(vv ? vv.offsetTop : 0)}px`);
  };
  set();
  vv?.addEventListener("resize", set);
  vv?.addEventListener("scroll", set);
  window.addEventListener("resize", set);
  return () => {
    vv?.removeEventListener("resize", set);
    vv?.removeEventListener("scroll", set);
    window.removeEventListener("resize", set);
    root.style.removeProperty("--app-h");
    root.style.removeProperty("--app-top");
  };
}

/** How far down the page is, also behind an open overlay. */
export const pageTop = () => (overlays ? savedY : window.scrollY);
/** Moves the page by `dy` px without an animation, also behind an open overlay. */
export function shiftPage(dy: number) {
  if (Math.abs(dy) < 1) return;
  if (!overlays) return window.scrollBy({ top: dy, behavior: "instant" });
  savedY = Math.max(0, savedY + dy);
  document.body.style.top = `-${savedY}px`;
}

/** Call while an overlay is open: real visible height + page scroll lock. Nested overlays share one lock. Exported for tests. */
export function openOverlay(): () => void {
  if (overlays++ === 0) {
    savedY = window.scrollY;
    const b = document.body.style;
    b.position = "fixed";
    b.top = `-${savedY}px`;
    b.left = "0";
    b.right = "0";
    b.overflow = "hidden";
    stopVV = trackViewport();
  }
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    if (--overlays > 0) return;
    const b = document.body.style;
    b.position = b.top = b.left = b.right = b.overflow = "";
    window.scrollTo(0, savedY);
    stopVV?.();
    stopVV = null;
  };
}
