/** V_40: the sentence under a day's move. Pure; the words are in the on-demand part of every language. */
import type { T } from "../i18n/core";
import type { LikeToday } from "./math";

export const likeLine = ({ k, n }: LikeToday, pct: number, t: T): string => (k ? t(pct > 0 ? "like.up" : "like.down", { k, n }) : t(pct > 0 ? "like.up0" : "like.down0", { n }));
