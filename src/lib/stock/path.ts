/** The address of a company's page: the one place that builds it. Browser-safe. */
export const stockPath = (symbol: string, lang?: string) => `/stock/${encodeURIComponent(symbol)}${lang ? `?lang=${lang}` : ""}`;

/** The symbol in an address; a broken escape ("%E0") stays as it is, and is then no symbol. */
export function symbolFrom(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
