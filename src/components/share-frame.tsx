/** The dark card behind every share picture (stories, the track record): logo and a label on top, two facts below. Drawn by next/og, so inline styles and flex only. */
import type { ReactNode } from "react";

/**
 * V_45: the picture library picks its letter shapes by itself, and takes the Japanese ones for any Chinese character unless
 * it is told the language. It knows only these names and refuses others.
 */
const SHAPES: Record<string, string> = { zh: "zh-CN", ja: "ja-JP", ko: "ko-KR" };

/** The dash of a Japanese range of dates is not in the picture's letters: it came out as an empty box. */
export const drawn = (s: string) => s.replace(/[～〜]/g, "–");

export function ShareFrame({ lang, right, foot, children }: { lang: string; right: string; foot: [string, string]; children: ReactNode }) {
  return (
    <div lang={SHAPES[lang]} style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #0b0b0f 0%, #16162a 60%, #24123a 100%)", color: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="52" height="52" viewBox="0 0 64 64">
            <path d="M10 46 L26 30 L36 38 L54 18" fill="none" stroke="#5e9bff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="54" cy="18" r="5" fill="#fff" />
          </svg>
          <div style={{ fontSize: 36 }}>InvestHepi</div>
        </div>
        <div style={{ color: "#a1a1a6" }}>{drawn(right)}</div>
      </div>
      {children}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#c7c7cc" }}>
        <div>{drawn(foot[0])}</div>
        <div>{drawn(foot[1])}</div>
      </div>
    </div>
  );
}
