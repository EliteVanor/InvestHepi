/**
 * V_46: saving data. It follows the device ("Data Saver" in Android and Chrome, which browsers tell as
 * `navigator.connection.saveData`; iPhones do not tell, so there it is a choice in Settings). `data-saver` is set on the page
 * by the head script (layout.tsx) before the first paint. While it is on: only the open section loads, everything refreshes three
 * times less often, and there is no blur and no moving background (1-core.css).
 */
export const SAVER_KEY = "ih-saver";
export const SAVER_SLOWER = 3;

/** Is this page saving data? False on the server. */
export const saving = (): boolean => typeof document !== "undefined" && document.documentElement.hasAttribute("data-saver");
/** How long to wait between two refreshes that are `ms` apart without it. */
export const slower = (ms: number): number => (saving() ? ms * SAVER_SLOWER : ms);

export function setSaving(on: boolean): void {
  if (on) document.documentElement.setAttribute("data-saver", "");
  else document.documentElement.removeAttribute("data-saver");
  try {
    localStorage.setItem(SAVER_KEY, JSON.stringify(on ? "on" : "off"));
  } catch {}
}
