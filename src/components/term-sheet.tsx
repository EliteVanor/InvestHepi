"use client";

/** One word explained, over the page: the built-in glossary first, an AI concept card (/api/concepts) for the rest. */
import { useEffect, useState } from "react";
import { usePrefs } from "./prefs";
import { Sheet } from "./primitives";
import { cachedConcept, loadConcept, type ConceptView } from "./story-links";
import { learnAgain } from "./term-review";

export function TermSheet({ slug: first, name, onClose }: { slug: string; name: string; onClose: () => void }) {
  const { t, api, lang } = usePrefs();
  // The words read on the way here, so "Read next" has a way back.
  const [trail, setTrail] = useState([{ slug: first, name }]);
  const { slug, name: shown } = trail[trail.length - 1];
  const [state, setState] = useState<{ c?: ConceptView | null; failed?: boolean }>(() => ({ c: cachedConcept(slug, lang) }));
  useEffect(() => {
    let live = true;
    setState({ c: cachedConcept(slug, lang) });
    learnAgain(slug);
    loadConcept(api, slug, lang).then((c) => live && setState({ c }), () => live && setState({ failed: true }));
    return () => {
      live = false;
    };
  }, [api, slug, lang]);
  const c = state.c;
  const go = (id: string, n: string) => setTrail((x) => [...x, { slug: id, name: n }]);
  const back = trail[trail.length - 2];
  return (
    <Sheet title={c?.term ?? shown} onClose={onClose}>
      <div className="concept-body" aria-live="polite">
        {back && (
          <button className="meta-link concept-back" onClick={() => setTrail((x) => x.slice(0, -1))}>
            ‹ {back.name}
          </button>
        )}
        {state.failed ? (
          <p className="muted">{t("concept.failed")}</p>
        ) : c === undefined ? (
          <p className="muted">{t("concept.loading")}</p>
        ) : c === null ? (
          <p className="muted">{t("concept.missing")}</p>
        ) : (
          <>
            <p className="concept-plain">{c.plain}</p>
            {c.example && (
              <div className="concept-example">
                <b>{t("concept.example")}</b>
                <p>{c.example}</p>
              </div>
            )}
            {!!c.see?.length && (
              <div>
                <h3 className="concept-next">{t("term.see")}</h3>
                <div className="story-concepts">
                  {c.see.map((s) => (
                    <button key={s.id} className="concept-chip" onClick={() => go(s.id, s.name)}>
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <p className="concept-links">
          {c?.see && (
            <a className="meta-link" href={`/learn/${c.slug}?lang=${lang}`}>
              {t("sp.page")} ›
            </a>
          )}
          <a className="meta-link" href={`/learn?lang=${lang}`}>
            {t("term.all")} ›
          </a>
        </p>
      </div>
    </Sheet>
  );
}
