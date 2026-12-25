/** V_48: a text with the small numbers of its sources: one tap opens the report (lib/stories/cite.ts). No hooks: the app's cards and the server's pages draw it. */
import { Fragment, type ReactNode } from "react";
import { safeHttpUrl } from "@/lib/safe-url";
import { placeCites, type Ref } from "@/lib/stories/cite";

/** `draw`: how a piece of the text is drawn (with its glossary words). `from`: where the piece starts in the text. */
export function Cited({ text, cites, refs, label, draw }: { text: string; cites?: number[][]; refs?: Ref[]; label: (n: number, outlet: string) => string; draw: (piece: string, from: number) => ReactNode }) {
  if (!cites || !refs?.length) return <>{draw(text, 0)}</>;
  let from = 0;
  return (
    <>
      {placeCites(text, cites).map((s, i) => {
        const at = from;
        from += s.text.length;
        const bare = s.text.trimEnd();
        return (
          <Fragment key={i}>
            {draw(bare, at)}
            {s.refs.map((r) => refs[r] && <SourceNumber key={r} n={r + 1} of={refs[r]} label={label} />)}
            {s.text.slice(bare.length)}
          </Fragment>
        );
      })}
    </>
  );
}

function SourceNumber({ n, of, label }: { n: number; of: Ref; label: (n: number, outlet: string) => string }) {
  const href = safeHttpUrl(of.link);
  if (!href) return null;
  return (
    <a className="cite" href={href} target="_blank" rel="noreferrer" aria-label={label(n, of.source)} title={of.source}>
      {n}
    </a>
  );
}
