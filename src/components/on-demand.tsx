"use client";

/**
 * Parts of the page that load when first opened (sheets, Ask AI, catch-up). Their file can fail to
 * arrive (a dropped connection, or a deploy while the page was open), and an import that fails takes the
 * whole page down, so it is tried twice and then answered with a message; the part closes itself.
 */
import dynamic from "next/dynamic";
import { useEffect, type ComponentType, type ReactNode } from "react";
import { restOfEnglish } from "@/lib/i18n/load";
import { usePrefs } from "./prefs";
import { useToast } from "./toast";

const RETRY_MS = 800;
const withWords = <C,>(load: () => Promise<C>) => Promise.all([load(), restOfEnglish()]).then(([c]) => c);

function LoadFailed({ onClose }: { onClose?: () => void }) {
  const { t } = usePrefs();
  const toast = useToast();
  useEffect(() => {
    toast(t("ui.loadFailed"), "error");
    onClose?.();
    // Once per failed opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** `load`, with the words it may show, and one more try; when that fails too, `whenFailed` stands in for the component. */
export const loadOr = <P,>(load: () => Promise<ComponentType<P>>, whenFailed: ComponentType<P>, retryMs = RETRY_MS): Promise<ComponentType<P>> =>
  withWords(load)
    .catch(() => new Promise<void>((r) => setTimeout(r, retryMs)).then(() => withWords(load)))
    .catch(() => whenFailed);

/** A sheet or panel in its own file. Browser only; renders nothing until its code is here. */
export const onDemand = <P extends object>(load: () => Promise<ComponentType<P>>) => dynamic<P>(() => loadOr(load, LoadFailed as ComponentType<P>), { ssr: false });

const Nothing = () => null;
/** The same for a block inside the page: left out quietly when it can't load. `wait` holds its place until its code is here. */
export const optionalPart = <P extends object>(load: () => Promise<ComponentType<P>>, wait: () => ReactNode = () => null, whenFailed: ComponentType = Nothing) => dynamic<P>(() => loadOr(load, whenFailed as ComponentType<P>), { ssr: false, loading: wait });

/** `whenFailed` of a part too large to leave out in silence: says so, with the one thing that helps. */
export function PartMissing() {
  const { t } = usePrefs();
  return (
    <div className="card part-missing" role="status">
      <p>{t("ui.loadFailed")}</p>
      <button className="btn-plain" onClick={() => location.reload()}>
        {t("ui.reload")}
      </button>
    </div>
  );
}

/** The sidebar's stand-in keeps its column: without it the page itself slid into those 200 px (V_46). */
export const SidebarMissing = () => (
  <aside className="sidebar">
    <PartMissing />
  </aside>
);
