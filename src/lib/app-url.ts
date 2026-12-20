/** Public URL of the app, for links in emails and share previews (Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically). */
export function appUrl(): string | null {
  const u = process.env.APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (!u) return null;
  return u.startsWith("http") ? u.replace(/\/$/, "") : `https://${u}`;
}
