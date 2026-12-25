/** V_48: what a card changed of what it had said (lib/stories/fixes.ts). No hooks: the app's cards and the server's pages draw it. */
import type { MsgKey } from "@/lib/i18n/core";
import type { Fix } from "@/lib/stories/fixes";

const TITLE = { code: "fix.number", ai: "fix.wrong", person: "fix.person" } as const satisfies Record<Fix["by"], MsgKey>;

/** `read`: this reader saw the version before. */
export function Fixes({ fixes, t, when, lang, read = false }: { fixes?: Fix[]; t: (k: MsgKey) => string; when: (at: string) => string; lang: string; read?: boolean }) {
  if (!fixes?.length) return null;
  return (
    <div className="differ fixes" role="note">
      {read && <p>{t("fix.old")}</p>}
      <ul>
        {fixes.map((f) => (
          <li key={`${f.at}${f.by}`}>
            <b>{t(TITLE[f.by])}</b>
            <span>{when(f.at)}</span>
            {f.text ? (
              <p lang={f.lang}>{f.text}</p>
            ) : (
              <p className="was-now">
                <span>
                  {t("fix.was")} <q>{f.was}</q>
                </span>
                <span>
                  {t("fix.now")} <q>{f.now}</q>
                </span>
              </p>
            )}
          </li>
        ))}
      </ul>
      <a className="meta-link" href={`/corrections?lang=${lang}`}>
        {t("fix.all")} ›
      </a>
    </div>
  );
}
