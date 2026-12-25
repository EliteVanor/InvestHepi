/** V_48: outlets that give different figures for one thing, each in its own words with a link (lib/stories/differ.ts). No hooks: the app's cards and the server's pages draw it. */
import { relTime } from "@/lib/i18n/core";
import type { LangCode } from "@/lib/languages";
import { safeHttpUrl } from "@/lib/safe-url";
import type { Differ } from "@/lib/stories/differ";

export function DifferList({ said, lang, title, note }: { said: Differ; lang: LangCode; title: string; note: string }) {
  return (
    <div className="differ">
      <b>{title}</b>
      <ul>
        {said.map((s) => {
          const href = safeHttpUrl(s.link);
          return (
            <li key={s.source}>
              <q lang={s.lang}>{s.words}</q>
              <span>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    {s.source}
                  </a>
                ) : (
                  s.source
                )}
                {" · "}
                {relTime(s.at, lang)}
              </span>
            </li>
          );
        })}
      </ul>
      <small>{note}</small>
    </div>
  );
}
