"use client";

/** The reader's own calls on this device (rules in lib/own-calls.ts). */
import { useCallback, useState } from "react";
import { isOwnCalls } from "@/lib/ls-shape";
import { NO_OWN, addPick, type OwnCalls } from "@/lib/own-calls";
import type { Direction } from "@/lib/types";
import { lsGet, lsSet } from "./prefs";

const KEY = "ih-own";
export const loadOwnCalls = (): OwnCalls => lsGet<OwnCalls>(KEY, NO_OWN, isOwnCalls);

export function useOwnCalls() {
  const [own, setOwn] = useState<OwnCalls>(loadOwnCalls);
  // Read again before each write: another tab may have picked meanwhile.
  const save = useCallback((change: (o: OwnCalls) => OwnCalls) => {
    const next = change(loadOwnCalls());
    lsSet(KEY, next);
    setOwn(next);
  }, []);
  const pick = useCallback((id: string, d: Direction) => save((o) => addPick(o, id, d, Date.now())), [save]);
  const setOn = useCallback((on: boolean) => save((o) => ({ ...o, on })), [save]);
  return { own, pick, setOn };
}
