import type { Metadata, Viewport } from "next";
import { appUrl } from "@/lib/app-url";
import { firstScript, lookScript, wordsScript } from "@/lib/head-script";
import { multiUser } from "@/lib/mode";
import { LookAgain } from "@/components/look-again";
import { Visits } from "@/components/visits";
// One stylesheet in four parts, in cascade order (later parts override earlier ones: keep this order).
import "./styles/1-core.css";
import "./styles/2-tools.css";
import "./styles/3-reading-and-wide.css";
import "./styles/4-panels-and-track.css";

// Share previews (Zalo, Facebook, Messenger, X read Open Graph): a news-first line in Vietnamese first, since
// Vietnamese readers matter most, then English; the image is opengraph-image.tsx. metadataBase makes the
// image URL absolute, which those crawlers need.
const DESCRIPTION = "Tin quan trọng hôm nay, giải thích dễ hiểu, kèm tác động lên thị trường. The day's important news, explained, with what it means for markets.";
const base = appUrl();

export const metadata: Metadata = {
  title: "InvestHepi",
  description: DESCRIPTION,
  applicationName: "InvestHepi",
  ...(base ? { metadataBase: new URL(base) } : {}),
  openGraph: { type: "website", siteName: "InvestHepi", title: "InvestHepi", description: DESCRIPTION, locale: "vi_VN", alternateLocale: ["en_US"] },
  twitter: { card: "summary_large_image", title: "InvestHepi", description: DESCRIPTION },
  // Feed readers find the sections' feeds from any page address (accounts mode: a password app publishes nothing).
  ...(multiUser() ? { alternates: { types: { "application/rss+xml": [["world", "World"], ["us", "US"], ["vn", "Việt Nam"]].map(([s, name]) => ({ url: `/rss/${s}`, title: `InvestHepi · ${name}` })) } } } : {}),
  appleWebApp: { capable: true, title: "InvestHepi", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f5f7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning {...(multiUser() ? { "data-accounts": "" } : {})}>
      <head>
        <script id="look" dangerouslySetInnerHTML={{ __html: `${lookScript};${wordsScript}${multiUser() ? `;${firstScript}` : ""}` }} />
      </head>
      <body>
        <LookAgain />
        {children}
        <Visits />
      </body>
    </html>
  );
}
