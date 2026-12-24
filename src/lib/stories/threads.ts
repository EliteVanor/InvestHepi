/**
 * V_47: stories over days. `threads:<section>` is one key per shared section with every story it showed in the last 30 days, each
 * with its steps: when, the title, one line. A story run reads it in the same command as its index and adds what it wrote, so a
 * run costs one more write and nothing else. Which story goes on from which is decided in thread.ts, by code. No AI.
 *
 * A story of one reader's interests is not here: threads are shared by all readers of a section.
 */
import { type SaidDay, saidDate, saidKey } from "../said";
import { getJSON, getMany, setJSON } from "../store";
import { type LinkSection, storyPath } from "./link";
import { CARD_TTL_SEC } from "./store";
import { threadFor, type Sign } from "./thread";
import type { StoryCard, ThreadMark } from "./types";
import { clip } from "./view";

export const THREAD_DAYS = 30;
/** The first step and the latest ones are kept. */
export const MOST_STEPS = 12;
/** One key a section: this many characters at most (about 18 days of single stories; one that goes on is never dropped for a single one). */
export const MOST_CHARS = 150_000;
const LINE = 150;

export interface Step {
  /** The story card's id. */
  id: string;
  at: string;
  title: string;
  /** What happened, one sentence. */
  line: string;
  /** What the card said to watch next. */
  watch?: string;
  /** The markets it named. */
  sym?: string[];
  sign: Sign;
}
export interface Thread {
  id: string;
  steps: Step[];
}
export interface ThreadFile {
  at: string;
  /** The language of the texts. */
  lang: string;
  threads: Thread[];
}

export const threadsKey = (section: LinkSection) => `threads:${section}`;

/** The first sentence, not cut at "U.S." or "3.5". */
export function firstSentence(text: string, most = LINE): string {
  const t = text.replace(/\s+/g, " ").trim();
  for (const m of t.matchAll(/[.!?。！？]["”»]?(?=\s+[\p{Lu}\d"“«]|$)|[。！？]/gu)) {
    const s = t.slice(0, m.index + m[0].length);
    if (s.length >= 40 && !/\b(\p{Lu}|Mr|Mrs|Ms|Dr|St|No|vs|Inc|Corp|Co|Ltd|TP)\.$/u.test(s)) return clip(s, most);
  }
  return clip(t, most);
}

const stepOf = (c: StoryCard, sign: Sign): Step => ({ id: c.id, at: c.explainedAt, title: c.title, line: firstSentence(c.what), ...(c.watch ? { watch: clip(c.watch, LINE) } : {}), ...(c.markets.length ? { sym: c.markets.map((m) => m.symbol).slice(0, 4) } : {}), sign });

/** The steps before the version of a card written at `at`. */
export const stepsBefore = (t: Thread, at: string): Step[] => t.steps.filter((s) => s.at < at);
export const markOfThread = (t: Thread, at: string): ThreadMark | undefined => {
  const before = stepsBefore(t, at);
  return before.length ? { id: t.id, n: before.length, since: before[0].at } : undefined;
};

/**
 * The file with this run's new cards added. Pure. A card written again in new words is one more step of its own thread; one with the
 * same words is not. `signs`: by card id; a card without one (a routine report) joins and starts nothing.
 */
export function addToThreads(file: ThreadFile | null, cards: StoryCard[], signs: Map<string, Sign | null>, now: Date): { file: ThreadFile; marks: Map<string, ThreadMark> } {
  const from = new Date(now.getTime() - THREAD_DAYS * 86400_000).toISOString();
  const threads = (file?.threads ?? []).map((t) => ({ ...t, steps: t.steps.filter((s) => s.at >= from) })).filter((t) => t.steps.length);
  const marks = new Map<string, ThreadMark>();
  for (const c of cards) {
    const sign = signs.get(c.id);
    let t = threads.find((x) => x.steps.some((s) => s.id === c.id));
    if (!t && !sign) continue;
    if (!t) {
      const i = threadFor(sign!, threads.map((x) => x.steps.map((s) => s.sign)));
      t = threads[i] ?? (threads.push({ id: c.id, steps: [] }), threads[threads.length - 1]);
    }
    const last = t.steps[t.steps.length - 1];
    const step = stepOf(c, sign ?? last.sign);
    if (!last || (step.at > last.at && step.line !== last.line)) t.steps.push(step);
    if (t.steps.length > MOST_STEPS) t.steps.splice(1, t.steps.length - MOST_STEPS);
    const mark = markOfThread(t, c.explainedAt);
    if (mark) marks.set(c.id, mark);
  }
  // What to watch next matters for the latest step only (and for the one before it, next to what happened then).
  for (const t of threads) t.steps = t.steps.map((s, i) => (i < t.steps.length - 2 && s.watch ? { ...s, watch: undefined } : s));
  return { file: { at: now.toISOString(), lang: cards[0]?.lang ?? file?.lang ?? "en", threads: fitThreads(threads) }, marks };
}

/** Too long for one key: single stories go first, the oldest before the newer ones, then the threads that ended longest ago. */
function fitThreads(threads: Thread[]): Thread[] {
  const size = new Map(threads.map((t) => [t, JSON.stringify(t).length + 1] as const));
  let left = [...size.values()].reduce((a, b) => a + b, 0);
  if (left <= MOST_CHARS) return threads;
  const lastAt = (t: Thread) => t.steps[t.steps.length - 1].at;
  const out = new Set<Thread>();
  for (const t of [...threads].sort((a, b) => Number(a.steps.length > 1) - Number(b.steps.length > 1) || lastAt(a).localeCompare(lastAt(b)))) {
    if (left <= MOST_CHARS) break;
    out.add(t);
    left -= size.get(t)!;
  }
  return threads.filter((t) => !out.has(t));
}
/** Read before the AI call, in the run's first command: after it, the shared reading of a run is too old and would be a command more. */
export const loadThreads = (section: LinkSection): Promise<ThreadFile | null> => getJSON<ThreadFile>(threadsKey(section)).catch(() => null);

/** Adds a run's new cards and returns them with their mark. Never throws: a story without its past is still a story. */
export async function keepThreads(section: LinkSection, had: ThreadFile | null, cards: StoryCard[], signs: Map<string, Sign | null>, now: Date): Promise<StoryCard[]> {
  if (!cards.length) return cards;
  try {
    const { file, marks } = addToThreads(had, cards, signs, now);
    if (JSON.stringify(file.threads) !== JSON.stringify(had?.threads)) await setJSON(threadsKey(section), file, THREAD_DAYS * 86400);
    return cards.map((c) => (marks.has(c.id) ? { ...c, thread: marks.get(c.id) } : c));
  } catch (e) {
    console.error("threads failed:", (e as Error).message);
    return cards;
  }
}

export const isAlive = (s: Pick<Step, "at">, now: number) => now - Date.parse(s.at) < CARD_TTL_SEC * 1000;

/** One step as a reader sees it. */
export interface ShownStep {
  id: string;
  at: string;
  title: string;
  line: string;
  watch?: string;
  /** The language of the title and the line. */
  lang: string;
  /** Its own page while the card is kept, then the page of its day. */
  href: string;
}

/**
 * Steps in the reader's language where that day was translated anyway (`said:<section>:<date>:<lang>`), else as written. One read
 * for all of them. Never an AI call.
 */
export async function stepsIn(section: LinkSection, file: Pick<ThreadFile, "lang">, steps: Step[], lang: string, now = Date.now()): Promise<ShownStep[]> {
  const href = (s: Step) => (isAlive(s, now) ? storyPath(section, s.id, lang) : `/day/${saidDate(section, Date.parse(s.at))}?lang=${lang}`);
  const plain = steps.map((s): ShownStep => ({ href: href(s), id: s.id, at: s.at, title: s.title, line: s.line, ...(s.watch ? { watch: s.watch } : {}), lang: file.lang }));
  if (lang === file.lang || !steps.length) return plain;
  const dates = [...new Set(steps.map((s) => saidDate(section, Date.parse(s.at))))];
  const days = await getMany<SaidDay>(dates.map((d) => saidKey(section, d, lang))).catch(() => []);
  const by = new Map(days.flatMap((d, i) => (d ? d.stories.map((s) => [`${dates[i]} ${s.id}`, s] as const) : [])));
  return plain.map((s) => {
    const t = by.get(`${saidDate(section, Date.parse(s.at))} ${s.id}`);
    // The day keeps the last words of a story: another version of it would be told under the wrong hour.
    return t?.what && t.at === s.at ? { href: s.href, id: s.id, at: s.at, title: t.title, line: firstSentence(t.what), ...(t.watch ? { watch: t.watch } : {}), lang } : s;
  });
}
