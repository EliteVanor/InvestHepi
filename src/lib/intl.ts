/**
 * The browser's own writers of dates, numbers, lists and names, each made once (V_58). Making one takes about a hundred times as long as
 * using it: on a slow phone the front page spent a fifth of a second of its first two on it, and a company page wrote every bar of its chart
 * with a new one at each redraw. scripts/v19/intl-once.ts fails on one that is made anywhere else.
 */
const made = new Map<string, unknown>();
/** A server meets the zones of many readers; past this it starts again. */
const MOST = 400;

function once<T>(kind: string, locale: Intl.LocalesArgument, o: object | undefined, make: () => T): T {
  const key = kind + JSON.stringify([locale, o]);
  let f = made.get(key) as T | undefined;
  if (!f) {
    f = make(); // an unknown zone throws here, and nothing is kept
    if (made.size >= MOST) made.clear();
    made.set(key, f);
  }
  return f;
}

/** Without a zone it follows the device, which may travel while the page is open: that one is not kept. */
export const dateFmt = (locale: Intl.LocalesArgument, o: Intl.DateTimeFormatOptions) => (o.timeZone ? once("d", locale, o, () => new Intl.DateTimeFormat(locale, o)) : new Intl.DateTimeFormat(locale, o));
export const numFmt = (locale: Intl.LocalesArgument, o?: Intl.NumberFormatOptions) => once("n", locale, o, () => new Intl.NumberFormat(locale, o));
export const relFmt = (locale: Intl.LocalesArgument, o: Intl.RelativeTimeFormatOptions) => once("r", locale, o, () => new Intl.RelativeTimeFormat(locale, o));
export const listFmt = (locale: Intl.LocalesArgument, o: Intl.ListFormatOptions) => once("l", locale, o, () => new Intl.ListFormat(locale, o));
export const nameFmt = (locale: Intl.LocalesArgument, o: Intl.DisplayNamesOptions) => once("w", locale, o, () => new Intl.DisplayNames(locale, o));
