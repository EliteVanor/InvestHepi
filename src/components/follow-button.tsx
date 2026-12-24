"use client";

/** V_47: "Follow this story" on the story's own page. The page knows no account: the app tells it at its next opening. */
import { useEffect } from "react";
import { keyOf, type Follow } from "@/lib/follows";
import { IconPlus, IconX } from "./Icons";
import { useFollows } from "./follows";

export function FollowButton({ story, words }: { story: Follow; words: { add: string; stop: string; done: string } }) {
  const { follows, add, remove, seen } = useFollows();
  const key = keyOf(story);
  const on = follows.some((f) => keyOf(f) === key);
  // Whoever opens the page has seen what it shows.
  useEffect(() => void seen(key, story.seen, story.title), [seen, key, story.seen, story.title, on]);
  return (
    <p className="sp-follow sp-screen">
      <button className="pill-btn" onClick={() => (on ? remove(key) : add(story))}>
        {on ? <IconX /> : <IconPlus />} {on ? words.stop : words.add}
      </button>{" "}
      <span role="status">{on ? words.done : ""}</span>
    </p>
  );
}
