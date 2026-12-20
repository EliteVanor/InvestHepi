import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "InvestHepi: the day's important news, explained";

/**
 * The share preview image (Zalo, Facebook, Messenger, X): the mark, the name and one line in Vietnamese and
 * English. Static, so it is built once and served from the CDN; no store reads, no AI.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 96px", background: "linear-gradient(135deg, #0b0b0f 0%, #16162a 60%, #24123a 100%)", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 64 64">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#0a84ff" />
                <stop offset=".55" stopColor="#5e5ce6" />
                <stop offset="1" stopColor="#bf5af2" />
              </linearGradient>
            </defs>
            <path d="M10 46 L26 30 L36 38 L54 18" fill="none" stroke="url(#g)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="54" cy="18" r="5" fill="#fff" />
          </svg>
          <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -2 }}>InvestHepi</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 46, lineHeight: 1.25, color: "#f5f5f7" }}>Tin quan trọng hôm nay, giải thích dễ hiểu</div>
        <div style={{ marginTop: 16, fontSize: 34, lineHeight: 1.3, color: "#a1a1a6" }}>The day&apos;s important news, explained</div>
      </div>
    ),
    size,
  );
}
