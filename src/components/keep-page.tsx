"use client";

/** V_36: a page that has to open without a network even when it is the first one a reader ever opened (/start, /safe, /long, /today). */
import { useEffect } from "react";
import { startOffline } from "@/lib/offline";

export function KeepPage() {
  useEffect(() => (process.env.NODE_ENV === "production" ? startOffline({ after: 1500, page: window.location.pathname + window.location.search }) : undefined), []);
  return null;
}
