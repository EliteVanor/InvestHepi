/** The dark card behind every share picture (stories, the track record): logo and a label on top, two facts below. Drawn by next/og, so inline styles and flex only. */
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { drawn } from "@/lib/picture-text";

/**
 * V_45: the picture library picks its letter shapes by itself, and takes the Japanese ones for any Chinese character unless
 * it is told the language. It knows only these names and refuses others.
 */
const SHAPES: Record<string, string> = { zh: "zh-CN", ja: "ja-JP", ko: "ko-KR" };

/** Every text inside a picture, however deep, in signs that the picture has letters for. */
function inDrawnSigns(node: ReactNode, lang: string): ReactNode {
  if (typeof node === "string") return drawn(node, lang);
  if (Array.isArray(node)) return node.map((n) => inDrawnSigns(n, lang));
  if (!isValidElement(node)) return node;
  const e = node as ReactElement<{ children?: ReactNode }>;
  return e.props.children === undefined ? e : cloneElement(e, undefined, inDrawnSigns(e.props.children, lang));
}

/** The room between the logo and the foot of a wide picture, and its width. */
export const WIDE_ROOM = 630 - 2 * 64 - 52 - 40 - 24;
export const WIDE_WIDTH = 1200 - 2 * 72;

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
        <div style={{ color: "#a1a1a6" }}>{drawn(right, lang)}</div>
      </div>
      {inDrawnSigns(children, lang)}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 32, fontSize: 30, color: "#c7c7cc" }}>
        {/* `flex: 1`, not only `flexShrink`: the picture library then wraps a long note instead of printing it over the source. */}
        <div style={{ flex: 1 }}>{drawn(foot[0], lang)}</div>
        <div style={{ flexShrink: 0 }}>{drawn(foot[1], lang)}</div>
      </div>
    </div>
  );
}
