"use client";

/** V_45: the same page in another language, one tap. A choice made here holds for this visit; the app's own setting stays as it is. */
import { isLang, type LangCode } from "@/lib/languages";
import { HERE_LANG } from "./chosen-lang";

export function LangLink({ to, text, current, className }: { to: LangCode; text: string; current?: boolean; className?: string }) {
  return (
    <a
      className={className}
      href={`?lang=${to}`}
      hrefLang={to}
      lang={to}
      rel="nofollow"
      aria-current={current ? "true" : undefined}
      onClick={(e) => {
        try {
          sessionStorage.setItem(HERE_LANG, isLang(to) ? to : "");
        } catch {}
        // The rest of the address (a chosen year, a second company) stays.
        const u = new URL(window.location.href);
        u.searchParams.delete("hl");
        u.searchParams.set("lang", to);
        e.currentTarget.href = u.toString();
      }}
    >
      {text}
    </a>
  );
}
