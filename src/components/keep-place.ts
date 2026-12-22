"use client";

/** V_37: the page changes around the reader (Calm, Quick, Full) and the part they were reading stays where it was. */
import { pageTop, shiftPage } from "./overlay";

/** Under the top bar: what starts above this line is not what the reader looks at. */
const TOP = 90;
/** Cards that load after the switch still push the page for this long. */
const HOLD_MS = 4000;
const places = () => [...document.querySelectorAll<HTMLElement>("main [data-place]")];
let stopLast: (() => void) | null = null;

/**
 * Runs `change` (which must render at once: flushSync) and puts the part on top of the screen back to the same
 * height. Parts carry `data-place`. One that is gone (a fourth story, in Calm) hands over to the page's `end`.
 */
export function keepPlace(change: () => void): void {
  stopLast?.();
  const at = pageTop() < 40 ? undefined : places().find((e) => e.getBoundingClientRect().bottom > TOP);
  const y = at?.getBoundingClientRect().top ?? 0;
  change();
  if (!at) return;
  const now = places();
  const same = now.find((e) => e.dataset.place === at.dataset.place);
  const el = same ?? now.find((e) => e.dataset.place === "end");
  if (!el) return;
  const want = same ? y : TOP;
  const put = () => shiftPage(el.getBoundingClientRect().top - want);
  put();
  const ro = new ResizeObserver(put);
  ro.observe(document.querySelector("main")!);
  const events = ["wheel", "touchmove", "keydown", "pointerdown"];
  const stop = () => {
    ro.disconnect();
    window.clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, stop));
    stopLast = null;
  };
  const timer = window.setTimeout(stop, HOLD_MS);
  events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  stopLast = stop;
}
