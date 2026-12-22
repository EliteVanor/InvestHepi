/**
 * V_36: the texts of the two pages for beginners, `/start` (seven lessons) and `/safe` (eight questions about an
 * offer). One file per language, server only: the pages pass the words to their small browser parts. The rules the
 * texts follow (short, no product, no advice, never "this is safe") are checked by `scripts/v19/guide.ts`.
 */
export const LESSONS = ["index", "share", "prices", "risk", "fees", "page", "who"] as const;
export type LessonId = (typeof LESSONS)[number];
export const SIGNS = ["promise", "hurry", "stranger", "link", "person", "code", "unlock", "name"] as const;
export type SignId = (typeof SIGNS)[number];

/** The right answer of each lesson's question, the same place in every language. */
export const ANSWERS: Record<LessonId, 0 | 1 | 2> = { index: 1, share: 2, prices: 0, risk: 2, fees: 1, page: 0, who: 2 };

export interface Lesson {
  title: string;
  /** Short paragraphs. {low}, {high} and {gap} in the lesson on fees are worked out in `fees.ts`. */
  text: string[];
  /** What the picture shows, in words: the caption, and all a screen reader needs. */
  pic: string;
  /** The words inside the picture (`components/lesson-picture.tsx` says which is which). */
  labels: string[];
  q: string;
  options: [string, string, string];
  why: string;
}

export interface Guide {
  start: {
    title: string;
    intro: string;
    /** "Lesson {n}" */
    lesson: string;
    read: string;
    check: string;
    right: string;
    /** "{answer}" */
    wrong: string;
    answer: string;
    /** "{title}" */
    next: string;
    later: string;
    end: string;
    today: string;
    note: string;
    lessons: Record<LessonId, Lesson>;
    calc: { title: string; amount: string; growth: string; fee: string; years: string; result: string; note: string };
  };
  safe: {
    title: string;
    intro: string;
    yes: string;
    no: string;
    unsure: string;
    /** "{n} of 8 answered" */
    progress: string;
    one: string;
    /** "{n}" */
    many: string;
    stop: string;
    none: string;
    /** "{n}" */
    find: string;
    todo: string;
    steps: string[];
    paid: string;
    paidSteps: string[];
    all: string;
    official: string;
    /** "{date}" */
    officialNote: string;
    missing: string;
    kinds: { check: string; warn: string; report: string; call: string };
    police: string;
    world: string;
    others: string;
    again: string;
    share: string;
    shareFailed: string;
    /** The picture to send: its title and its last line. */
    picTitle: string;
    picFoot: string;
    /** `short` is the line on the picture. */
    signs: Record<SignId, { q: string; short: string; why: string }>;
  };
}
