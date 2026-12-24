/**
 * V_45: the story behind "Explain it to...", read from what the page already has: the stored briefing (kept 5 minutes), one
 * card, or the headlines without AI (shared for 15 minutes). Never a model call.
 */
import { isStaleBriefing } from "../briefings";
import { inTime } from "../day-parts";
import type { T } from "../i18n/core";
import type { LangCode } from "../languages";
import { rulesVariant } from "../pipeline";
import { withMemo } from "../store";
import type { LinkSection } from "../stories/link";
import { readStory, sectionBriefing } from "../stories/page";
import type { PlainStory, StoryCard } from "../stories/types";
import type { Digest } from "../types";
import { vnDay } from "../vn-day";
import { dayWords } from "../vn-day-lines";
import { topicsOf, type TellStory } from "./make";
import { TODAY_ID } from "./path";


/** What the front page shows for a section: the stored briefing, or while there is none (or it is over a day old) the headlines. */
export async function dayDigest(section: LinkSection, lang: string): Promise<Digest | null> {
  const d = await sectionBriefing(section, lang).catch(() => null);
  if (d?.stories?.length && !isStaleBriefing(d)) return d;
  const live = await withMemo(() => rulesVariant(section, lang)).catch(() => null);
  return live?.plainStories?.length ? live : d?.stories?.length ? d : null;
}

const fromCard = (c: StoryCard): TellStory => ({
  id: c.id, title: c.title, lang: c.lang, what: c.what, why: c.why, outlets: c.outlets, at: c.explainedAt, concepts: c.concepts, heads: [],
  markets: c.markets.map((m) => ({ symbol: m.symbol, direction: m.direction, text: m.text, ...(Number.isFinite(m.changePct) ? { pct: m.changePct } : {}) })),
});
function fromPlain(s: PlainStory, d: Digest, section: LinkSection, lang: string): TellStory {
  const quotes = [...d.quotes, ...(d.macro ?? [])];
  const head = d.news.find((n) => n.id === s.headId);
  const translated = !!head?.titleOrig;
  return {
    id: s.id, title: head?.title ?? s.title, lang: translated ? lang : section === "vn" ? "vi" : "en", what: "", why: "", outlets: s.outlets, at: s.at, concepts: [],
    markets: s.symbols.map((symbol) => ({ symbol, pct: quotes.find((q) => q.symbol === symbol)?.changePct })),
    heads: s.links.map((l) => ({ source: l.source, title: l.title })),
  };
}

export type TellRead = { kind: "ok"; story: TellStory; /** Its own page exists (`/s/...`): plain stories have none. */ page: boolean } | { kind: "gone" } | { kind: "down" };

export async function readTell(section: LinkSection, id: string, t: T, lang: LangCode): Promise<TellRead> {
  const got = await find(section, id, lang);
  if (got.kind !== "ok" || lang !== "vi" || !topicsOf(got.story).includes("gold")) return got;
  // A Vietnamese family asks for the SJC price. The day's numbers are shared by everyone; without them the line is left out.
  const vn = await inTime(vnDay(), 3000);
  const g = vn?.gold;
  if (g) {
    const w = dayWords(t, lang);
    got.story.gold = `${t("vd.gold")}: ${t("vd.g.price", { b: w.dong(g.buy, 4), s: w.dong(g.sell, 4) })} (${w.day(g.date)}, CafeF)`;
  }
  return got;
}

async function find(section: LinkSection, id: string, lang: LangCode): Promise<TellRead> {
  if (id !== TODAY_ID) {
    const r = await readStory(section, id, lang);
    if (r.kind === "ok") return { kind: "ok", story: fromCard(r.view.card), page: true };
  }
  const d = await dayDigest(section, lang);
  if (!d) return { kind: "down" };
  const cards = d.stories ?? [];
  if (id === TODAY_ID && cards[0]) return { kind: "ok", story: fromCard({ ...cards[0], lang: d.language ?? cards[0].lang }), page: true };
  const plain = cards.length ? undefined : id === TODAY_ID ? d.plainStories?.[0] : d.plainStories?.find((s) => s.id === id);
  return plain ? { kind: "ok", story: fromPlain(plain, d, section, lang), page: false } : { kind: "gone" };
}
