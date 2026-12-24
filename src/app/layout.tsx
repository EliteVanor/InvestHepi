import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { appUrl } from "@/lib/app-url";
import { multiUser } from "@/lib/mode";
import { LookAgain } from "@/components/look-again";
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

// Apply the saved theme, text size and reading mode before first paint, so nothing flashes or moves.
const themeScript = `(function(){window.ihLook=1;try{var t=JSON.parse(localStorage.getItem('ih-theme')||'"system"');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t)}var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#000000':'#f5f5f7');var z=JSON.parse(localStorage.getItem('ih-size')||'null');if(z==='large'||z==='largest')document.documentElement.setAttribute('data-size',z);var c=JSON.parse(localStorage.getItem('ih-contrast')||'null');if(c==='more'||(c!=='standard'&&matchMedia('(prefers-contrast: more)').matches))document.documentElement.setAttribute('data-contrast','more');var r=JSON.parse(localStorage.getItem('ih-mode')||'null');if(r==='calm'||r==='full')document.documentElement.setAttribute('data-mode',r)}catch(e){}})()`;

// The page arrives with English words on the first tab; they stay hidden (`data-words`, 1-core.css) until the
// reader's language and tab are set (prefs.tsx clears it), or 5 s, so a script that fails never hides them for good.
const wordsScript = `(function(){if(location.pathname!=='/')return;var r=document.documentElement;r.setAttribute('data-words','wait');setTimeout(function(){r.removeAttribute('data-words')},5000)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning {...(multiUser() ? { "data-accounts": "" } : {})}>
      <head>
        <script id="look" dangerouslySetInnerHTML={{ __html: `${themeScript};${wordsScript}` }} />
      </head>
      <body>
        <LookAgain />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
