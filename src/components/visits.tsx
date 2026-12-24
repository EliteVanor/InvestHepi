"use client";

/** Page counts (Vercel Web Analytics, no cookies). V_44: an address may hold what somebody searched for, so only its path is counted. */
import { Analytics } from "@vercel/analytics/next";

const pathOnly = <E extends { url: string }>(e: E): E => ({ ...e, url: e.url.split(/[?#]/)[0] });
export const Visits = () => <Analytics beforeSend={pathOnly} />;
