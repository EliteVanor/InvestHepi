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

/** How the page moves when a button moves it: at once for readers who asked their device for less motion (V_43). */
export const glide = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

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
  moveFrozen(dy);
  hold();
}

function moveFrozen(dy: number) {
  savedY = Math.max(0, savedY + dy);
  document.body.style.top = `-${savedY}px`;
}

/*
 * V_41: a frozen page has no scroll anchoring. When something above the reader arrives while a box is open (the home
 * market on a slow phone), closing the box put them 266 px away from the word they had tapped. So we remember one
 * line in the middle of the screen, and move the frozen page along with it.
 */
let held: { el: Element; y: number } | null = null;
let growth: ResizeObserver | null = null;
function hold() {
  held = null;
  if (savedY < 40) return; // at the top, the reader wants to see what arrives
  for (const part of [0.45, 0.55, 0.35, 0.65, 0.25]) {
    const hit = document.elementsFromPoint(window.innerWidth / 2, window.innerHeight * part).find((e) => e.closest("main"));
    const el = hit?.closest("p, h2, h3, li, a, button, [data-place]");
    if (el) return void (held = { el, y: el.getBoundingClientRect().top });
  }
}
function followHeld() {
  if (!held) return;
  if (!held.el.isConnected || !held.el.getClientRects().length) return hold(); // gone or hidden: start from what is there now
  const dy = held.el.getBoundingClientRect().top - held.y;
  if (Math.abs(dy) >= 1) moveFrozen(dy);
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
    hold();
    const main = document.querySelector("main");
    if (main) (growth = new ResizeObserver(followHeld)).observe(main);
  }
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    if (--overlays > 0) return;
    followHeld();
    growth?.disconnect();
    growth = held = null;
    const b = document.body.style;
    b.position = b.top = b.left = b.right = b.overflow = "";
    window.scrollTo(0, savedY);
    stopVV?.();
    stopVV = null;
  };
}
