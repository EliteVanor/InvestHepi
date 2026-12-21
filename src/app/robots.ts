import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";

/** Crawlers may read the public pages, never the API (each call there costs store commands). */
export default function robots(): MetadataRoute.Robots {
  const base = appUrl();
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, ...(base ? { sitemap: `${base}/sitemap.xml` } : {}) };
}
