"use client";

/** This device's storage, checked: every read passes a shape guard (lib/ls-shape.ts), a write says whether it worked. */
import { parseShaped, type Guard } from "@/lib/ls-shape";

/** Read a stored value; it must pass `valid` (the shape the caller expects) or the fallback is returned. */
export function lsGet<T>(key: string, fallback: T, valid: Guard<T>): T {
  try {
    return parseShaped(localStorage.getItem(key), fallback, valid);
  } catch {
    return fallback;
  }
}
/** false when the browser refused (private mode, storage full). */
export function lsSet(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
