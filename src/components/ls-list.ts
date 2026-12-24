"use client";

/** A list kept on this device, the same for every part of the page that shows it, and in step with other tabs. */
import { useSyncExternalStore } from "react";
import type { Guard } from "@/lib/ls-shape";
import { lsGet, lsSet } from "./ls";

export function lsList<T>(key: string, valid: Guard<T[]>) {
  const NONE: T[] = [];
  let list: T[] | null = null;
  const heard = new Set<() => void>();
  const read = () => (list ??= lsGet<T[]>(key, NONE, valid));
  function forget(e: StorageEvent) {
    // Another tab changed it (key null: everything was cleared).
    if (e.key !== null && e.key !== key) return;
    list = null;
    heard.forEach((f) => f());
  }
  function listen(f: () => void) {
    if (!heard.size) window.addEventListener("storage", forget);
    heard.add(f);
    return () => {
      heard.delete(f);
      if (!heard.size) window.removeEventListener("storage", forget);
    };
  }
  /** false when the browser keeps nothing (private mode, storage full). */
  const write = (next: T[]) => {
    if (!lsSet(key, next)) return false;
    list = next;
    heard.forEach((f) => f());
    return true;
  };
  return { read, write, use: () => useSyncExternalStore(listen, read, () => NONE) };
}
