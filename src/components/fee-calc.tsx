"use client";

/** V_36: what a yearly fee takes over the years, with the reader's own numbers. Worked out on the device; nothing is sent. */
import { useState } from "react";
import { afterFees, FEE_EXAMPLE } from "@/lib/guide/fees";
import type { Guide } from "@/lib/guide/types";
import { langInfo, type LangCode } from "@/lib/languages";
import { numFmt } from "@/lib/intl";

const LIMITS = { amount: [0, 1e15], growth: [-50, 50], fee: [0, 20], years: [1, 60] } as const;
type Field = keyof typeof LIMITS;

/** "1,5", "10.000" and "10 000" as readers type them: a comma or point before exactly three digits, with digits before it, groups thousands (never in a percentage or a number of years). */
export function readNumber(text: string, thousands = true): number {
  const s = text.replace(/[\s\u00a0\u202f'’]/g, "").replace(/−/g, "-");
  if (!/^-?[\d.,]*\d[.,]?$/.test(s)) return NaN;
  const grouped = thousands && (/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(s) || /^-?\d{1,3}([.,]\d{3})+[.,]\d+$/.test(s));
  if (!grouped) return Number(s.replace(",", "."));
  const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  const mark = s[last];
  // The last mark is the decimal one only when the marks before it are the other kind.
  const decimal = [...s].some((c) => (c === "." || c === ",") && c !== mark);
  return decimal ? Number(`${s.slice(0, last).replace(/[.,]/g, "")}.${s.slice(last + 1)}`) : Number(s.replace(/[.,]/g, ""));
}

export function FeeCalc({ words, lang }: { words: Guide["start"]["calc"]; lang: LangCode }) {
  const locale = langInfo(lang).locale;
  const num = (x: number) => numFmt(locale, { maximumFractionDigits: 0 }).format(x);
  const dec = (x: number) => numFmt(locale, { maximumFractionDigits: 2 }).format(x);
  const [v, setV] = useState<Record<Field, string>>({ amount: num(FEE_EXAMPLE.amount), growth: dec(FEE_EXAMPLE.growth), fee: dec(FEE_EXAMPLE.high), years: String(FEE_EXAMPLE.years) });
  const read = (f: Field) => {
    const n = readNumber(v[f], f === "amount");
    return n >= LIMITS[f][0] && n <= LIMITS[f][1] ? n : NaN;
  };
  const [amount, growth, fee, years] = (["amount", "growth", "fee", "years"] as const).map(read);
  const without = afterFees(amount, growth, 0, years);
  const withFee = afterFees(amount, growth, fee, years);
  const ok = Number.isFinite(without) && Number.isFinite(withFee) && without > 0;
  return (
    <details className="calc">
      <summary>{words.title}</summary>
      <div className="calc-fields">
        {(["amount", "growth", "fee", "years"] as const).map((f) => (
          <label key={f}>
            <span>{words[f]}</span>
            <input value={v[f]} inputMode="decimal" autoComplete="off" aria-invalid={Number.isNaN(read(f)) || undefined} onChange={(e) => setV({ ...v, [f]: e.target.value })} />
            {Number.isNaN(read(f)) && (
              <small>
                {num(LIMITS[f][0])} – {num(LIMITS[f][1])}
              </small>
            )}
          </label>
        ))}
      </div>
      <p className="calc-result" role="status">
        {ok ? words.result.replace("{a}", num(without)).replace("{b}", num(withFee)).replace("{c}", num(Math.round(without) - Math.round(withFee))).replace("{p}", dec(Math.round((1 - withFee / without) * 100))) : "–"}
      </p>
      <p className="quiz-note">{words.note}</p>
    </details>
  );
}
