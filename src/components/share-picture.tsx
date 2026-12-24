"use client";

/** A button for a picture made by the server: the phone's own share sheet with the file, or a download (V_36: /safe; V_45: the day, a story in large words). */
import { useState } from "react";
import { IconShare } from "./Icons";
import { sharePicture } from "./share";

export function SharePicture({ url, name, words, className = "pill-btn" }: { url: string; name: string; words: { share: string; failed: string }; className?: string }) {
  const [state, setState] = useState<"" | "busy" | "failed">("");
  return (
    <div className="share-pic sp-screen">
      <button
        className={className}
        aria-disabled={state === "busy"}
        onClick={async () => {
          if (state === "busy") return;
          setState("busy");
          setState((await sharePicture(url, name)) === "failed" ? "failed" : "");
        }}
      >
        <IconShare /> {words.share}
      </button>
      <span role="status">{state === "failed" ? words.failed : ""}</span>
    </div>
  );
}
