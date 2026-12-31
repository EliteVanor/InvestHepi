/** V_55: numbers that did not load are asked for again soon, less often each time, never more than usual; and not while nobody looks. */
import assert from "node:assert/strict";
import { keepAsking, SOON_MS } from "../../src/lib/ask-again";

type Timer = { at: number; fn: () => unknown };
let now = 0;
let timers: Timer[] = [];
const doc = { visibilityState: "visible", documentElement: { hasAttribute: (_: string) => saver } };
let saver = false;
Object.assign(globalThis, {
  document: doc,
  setTimeout: (fn: () => unknown, ms: number) => {
    const t = { at: now + ms, fn };
    timers.push(t);
    return t;
  },
  clearTimeout: (t: Timer) => (timers = timers.filter((x) => x !== t)),
});
/** Runs what is due until `ms` later. */
const pass = async (ms: number) => {
  const end = now + ms;
  for (;;) {
    for (let i = 0; i < 5; i++) await Promise.resolve();
    const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
    if (!next) break;
    timers = timers.filter((t) => t !== next);
    now = next.at;
    void next.fn();
  }
  now = end;
};
const MIN = 60_000;

(async () => {
  let ok = true;
  let asked: number[] = [];
  const start = () => ((asked = []), (timers = []), (now = 0), keepAsking(async () => (asked.push(now / 1000), ok), 5 * MIN));

  let stop = start();
  await pass(11 * MIN);
  assert.deepEqual(asked, [0, 300, 600], "as before while answers come");
  stop();
  await pass(20 * MIN);
  assert.equal(asked.length, 3, "nothing after the page is left");

  ok = false;
  stop = start();
  await pass(16 * MIN);
  assert.deepEqual(asked, [0, 20, 60, 140, 300, 600, 900], "20 s, 40, 80, 160, then as usual");
  ok = true;
  await pass(5 * MIN);
  ok = false;
  const n = asked.length;
  await pass(5 * MIN + SOON_MS);
  assert.deepEqual(asked.slice(n).map((s, i, l) => s - (l[i - 1] ?? s)), [0, 20, 40], "after an answer it starts at 20 s again");
  stop();

  /* a page nobody looks at asks once, then waits */
  doc.visibilityState = "hidden";
  stop = start();
  await pass(30 * MIN);
  assert.equal(asked.join(), "0");
  doc.visibilityState = "visible";
  stop();

  ok = true;
  saver = true;
  stop = start();
  await pass(11 * MIN);
  assert.ok(asked.length < 3, "less often when saving data");
  stop();
  console.log("ASK AGAIN OK");
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
