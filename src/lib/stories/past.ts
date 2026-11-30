/**
 * The past-event library (v19b design section 3). The model sees at most 3 candidates per story and
 * answers with an id or null; code fills date, move and source from `resolve`, so the model never writes
 * a past figure. Until the owner approves the list, `candidates` returns nothing ("no close precedent").
 */
import type { SectionId } from "../types";
import { fold } from "../mentions";
import type { Story } from "./cluster";
import { PAST_EVENT_DATA } from "./past-events";

export interface PastEvent {
  id: string;
  type: string;
  date: string;
  region: string;
  event: string;
  move: string;
  source: string;
  lesson: string;
  keywords: string[];
}

/** Re-verified by opened pages (past-events.ts); cited only once the owner approves (below). */
export const PAST_EVENTS: PastEvent[] = PAST_EVENT_DATA;
/** Owner approved the whole list on Nov 25 2026. */
export const LIBRARY_APPROVED: boolean = true;

/**
 * Words that point at an event type, in English and Vietnamese (matched like keywords). An entry's own
 * keywords are exact phrases from its day's headlines, so a new story worded differently ("export controls"
 * vs "chip curbs") missed it; a type trigger counts as one hit. The model still picks one or none.
 */
export const TYPE_TRIGGERS: Record<string, string[]> = {
  chip_export_controls: ["export control", "export controls", "export curbs", "export ban", "chip ban", "chip curbs", "chip restrictions", "kiem soat xuat khau", "han che xuat khau", "lenh cam xuat khau", "cam xuat khau chip"],
  tariffs_escalation: ["tariff hike", "new tariffs", "raises tariffs", "tariff threat", "trade war", "chien tranh thuong mai", "tang thue", "ap thue", "thue doi ung"],
  tariffs_relief: ["tariff truce", "tariff pause", "tariff cut", "trade deal", "lowers tariffs", "thoa thuan thuong mai", "giam thue", "hoan ap thue", "dinh chien thuong mai"],
  fed_hawkish: ["rate hike", "raises rates", "hawkish", "tang lai suat"],
  fed_dovish: ["rate cut", "cuts rates", "dovish", "giam lai suat", "ha lai suat"],
  oil_shock: ["oil spikes", "oil surges", "oil prices jump", "opec cut", "gia dau tang vot", "gia dau tang manh"],
  inflation_hot: ["inflation hotter", "inflation jumps", "cpi beats", "lam phat tang"],
  inflation_cool: ["inflation cools", "inflation eases", "lam phat ha nhiet", "lam phat giam"],
  jobs_weak: ["jobs report miss", "weak jobs", "unemployment rises", "that nghiep tang"],
  jobs_strong: ["strong jobs", "jobs beat", "hiring surges"],
  shutdown_politics: ["government shutdown", "debt ceiling", "chinh phu dong cua", "tran no"],
  sovereign_downgrade: ["credit downgrade", "downgrades us", "ha bac tin nhiem", "ha xep hang tin nhiem"],
  china_stimulus: ["china stimulus", "pboc cuts", "goi kich thich trung quoc", "trung quoc kich thich"],
  china_slowdown: ["china slowdown", "china growth slows", "kinh te trung quoc giam toc"],
  ai_disruption_scare: ["ai bubble", "ai stocks tumble", "bong bong ai"],
  ai_demand_strong: ["ai demand", "ai spending", "ai capex", "nhu cau ai"],
  earnings_beat: ["beats estimates", "tops estimates", "record profit", "loi nhuan ky luc", "vuot ky vong"],
  earnings_miss: ["misses estimates", "profit warning", "loi nhuan giam", "duoi ky vong"],
  yields_spike: ["yields surge", "bond selloff", "treasury yields jump", "loi suat trai phieu tang"],
  currency_shock: ["currency plunges", "dollar surges", "ty gia tang", "dong noi te mat gia"],
  geopolitical_shock: ["military strike", "invasion", "missile attack", "xung dot quan su", "tan cong ten lua"],
  financial_stress: ["bank run", "bank collapse", "credit crunch", "vo no ngan hang"],
  vn_property_credit: ["trai phieu doanh nghiep", "bat dong san dong bang", "vo no trai phieu"],
  vn_policy: ["nang hang thi truong", "ftse russell", "nghi dinh", "ngan hang nha nuoc"],
};

const REGION: Partial<Record<SectionId, string>> = { vn: "vn", us: "us" };

/**
 * Events whose keywords appear in the story's member titles (case- and accent-insensitive, whole words),
 * the section's own region first, then by how many keywords matched, then newest. `opts` is for tests.
 */
export function candidates(story: Story, section: SectionId, n = 3, opts: { approved?: boolean; events?: PastEvent[] } = {}): PastEvent[] {
  if (!(opts.approved ?? LIBRARY_APPROVED)) return [];
  const text = ` ${story.members.map((m) => fold(m.title)).join(" ")} `;
  const region = REGION[section];
  return (opts.events ?? PAST_EVENTS)
    .map((e) => {
      const has = (k: string) => !!k && text.includes(` ${k} `);
      const own = new Set(e.keywords.map(fold).filter(has)).size;
      const byType = (TYPE_TRIGGERS[e.type] ?? []).some((k) => has(fold(k))) ? 1 : 0;
      return { e, hits: own + byType };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => Number(b.e.region === region) - Number(a.e.region === region) || b.hits - a.hits || b.e.date.localeCompare(a.e.date))
    .slice(0, n)
    .map((x) => x.e);
}

export function resolve(id: string, events: PastEvent[] = PAST_EVENTS): PastEvent | undefined {
  return events.find((e) => e.id === id);
}
