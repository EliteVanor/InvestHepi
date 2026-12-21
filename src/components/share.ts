"use client";

/** Phones open the system share sheet (Zalo, Messenger, ...); elsewhere the text is copied. */
export async function shareText(o: { title: string; text: string; url?: string }): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share && window.matchMedia("(max-width: 719px)").matches) {
      await navigator.share(o);
      return "shared";
    }
    await navigator.clipboard.writeText([o.text, o.url].filter(Boolean).join("\n"));
    return "copied";
  } catch {
    return "failed"; // closed without sharing, or the browser refused
  }
}
