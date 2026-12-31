/**
 * V_36: the picture of each lesson (/start), drawn with the page's own boxes so its words wrap and grow with the
 * reader's text size. The caption under it says the same in words, so the drawing itself is hidden from screen readers.
 */
import type { CSSProperties, ReactNode } from "react";
import { feeExample } from "@/lib/guide/fees";
import type { LessonId } from "@/lib/guide/types";
import { langInfo, type LangCode } from "@/lib/languages";
import { numFmt } from "@/lib/intl";

/** The index of lesson 1: one large company at 60% of it and four small ones at 10% each. */
export const INDEX_EXAMPLE = [{ share: 60, move: 3 }, ...Array.from({ length: 4 }, () => ({ share: 10, move: -1 }))];
export const indexMove = () => INDEX_EXAMPLE.reduce((a, c) => a + (c.share * c.move) / 100, 0);
/** Lesson 4: after a fall of `pct` percent, the rise that gets back. */
export const riseBack = (pct: number) => (100 / (100 - pct) - 1) * 100;

const vars = (o: Record<string, string | number>) => o as CSSProperties;

export function LessonPicture({ id, labels, lang }: { id: LessonId; labels: string[]; lang: LangCode }) {
  const locale = langInfo(lang).locale;
  const num = (x: number) => numFmt(locale).format(x);
  const move = (x: number) => numFmt(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 }).format(x / 100).replace("-", "−");
  const bar = (value: number, label: string, tone = "", max = 100, text = num(value)) => (
    <div className={`pic-bar ${tone}`} style={vars({ "--h": value / max })}>
      <span className="pic-val">{text}</span>
      <i />
      <span>{label}</span>
    </div>
  );
  const drawn: Record<LessonId, () => ReactNode> = {
    // Width is the company's part of the index and height its move, so the areas add up to the index.
    index: () => (
      <div className="pic-index">
        <div className="pic-moves">
          {INDEX_EXAMPLE.map((c, i) => (
            <div key={i} className={c.move > 0 ? "up" : "down"} style={vars({ flexGrow: c.share, "--h": Math.abs(c.move) / 3 })}>
              <i>{i ? "" : move(c.move)}</i>
            </div>
          ))}
        </div>
        <div className="pic-under">
          <span style={{ flexGrow: 60 }}>{labels[0]}</span>
          <span style={{ flexGrow: 40 }}>
            {labels[1]} ({move(-1)})
          </span>
        </div>
        <p className="pic-total">
          {labels[2]} <b className="up">{move(indexMove())}</b>
        </p>
      </div>
    ),
    share: () => (
      <div className="pic-pair">
        <div>
          <div className="pic-one gone" />
          <b>{num(100)} → 0</b>
          <span>{labels[0]}</span>
        </div>
        <div>
          <div className="pic-twenty">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} className={i === 7 ? "gone" : undefined} />
            ))}
          </div>
          <b>{num(100)} → 95</b>
          <span>{labels[1]}</span>
        </div>
      </div>
    ),
    prices: () => (
      <div className="pic-bars">
        {bar(100, labels[0], "quiet")}
        {bar(90, labels[1])}
        <div className="pic-arrow down">
          <b>↓</b>
          <span>{labels[2]}</span>
        </div>
      </div>
    ),
    risk: () => (
      <div className="pic-bars">
        {bar(100, "", "quiet")}
        <div className="pic-arrow down">
          <b>{labels[0]}</b>
        </div>
        {bar(70, "")}
        <div className="pic-arrow up">
          <b>{labels[1]}</b>
        </div>
        {bar(100, "", "quiet")}
      </div>
    ),
    fees: () => {
      const f = feeExample();
      return (
        <div className="pic-lines">
          {([[f.low, labels[0], ""], [f.high, labels[1], "quiet"]] as const).map(([v, label, tone]) => (
            <div key={label} className={tone} style={vars({ "--w": v / f.low })}>
              <span>{label}</span>
              <i />
              <b>{num(v)}</b>
            </div>
          ))}
        </div>
      );
    },
    page: () => (
      <ol className="pic-page">
        {labels.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ol>
    ),
    who: () => (
      <ul className="pic-chat">
        {labels.slice(0, 3).map((l, i) => (
          <li key={l}>
            <span>{l}</span>
            <b>{labels[i + 3]}</b>
          </li>
        ))}
      </ul>
    ),
  };
  return (
    <div className="pic" aria-hidden="true">
      {drawn[id]()}
    </div>
  );
}
