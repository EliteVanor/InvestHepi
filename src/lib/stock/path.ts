/** The address of a company's page: the one place that builds it. Browser-safe. */
export const stockPath = (symbol: string, lang?: string) => `/stock/${encodeURIComponent(symbol)}${lang ? `?lang=${lang}` : ""}`;
