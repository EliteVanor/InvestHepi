"use client";

/** A phone with a share sheet of its own (Zalo, Messenger, ...). */
export const hasShareSheet = () => !!navigator.share && window.matchMedia("(max-width: 719px)").matches;

/** Phones open the system share sheet; elsewhere the text is copied. */
export async function shareText(o: { title: string; text: string; url?: string }): Promise<"shared" | "copied" | "failed"> {
  try {
    if (hasShareSheet()) {
      await navigator.share(o);
      return "shared";
    }
    await navigator.clipboard.writeText([o.text, o.url].filter(Boolean).join("\n"));
    return "copied";
  } catch {
    return "failed"; // closed without sharing, or the browser refused
  }
}

/** A picture made by the server: phones that can share files open the share sheet with it, elsewhere it is saved. */
export async function sharePicture(url: string, name: string): Promise<"shared" | "saved" | "failed"> {
  try {
    const res = await fetch(url);
    if (!res.ok) return "failed";
    return await giveFile(new File([await res.blob()], name, { type: "image/png" }));
  } catch {
    return "failed";
  }
}

/** The reader gets this file: the share sheet on phones that take it, a download elsewhere. */
export async function giveFile(file: File): Promise<"shared" | "saved" | "failed"> {
  try {
    if (window.matchMedia("(max-width: 719px)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return "shared";
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return "saved";
  } catch (e) {
    return (e as Error)?.name === "AbortError" ? "shared" : "failed"; // closing the share sheet is not a failure
  }
}
