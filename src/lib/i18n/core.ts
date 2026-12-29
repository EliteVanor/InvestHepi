/**
 * UI strings, the parts that carry no dictionary: types, the translator, relative times. Browser code
 * imports from here (and `load.ts` for a dictionary), never from `index.ts`, which holds all 8 languages:
 * every phone downloaded all of them until V_31. `scripts/v19/first-load.ts` fails if that comes back.
 */
import { langInfo, type LangCode } from "../languages";
import type { Dict, MsgKey } from "./en";
import { relFmt } from "../intl";

export type { Dict, MsgKey };

export type T = (key: MsgKey, vars?: Record<string, string | number>) => string;

/** `t` for one dictionary; a missing key falls back to English, then to the key itself. */
export function translator(d: Dict, en: Dict): T {
  return (key, vars) => {
    let s = d[key] ?? en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

export function relTime(iso: string, lang: LangCode): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = relFmt(langInfo(lang).locale, { numeric: "auto", style: "short" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}
