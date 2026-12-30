/**
 * V_59: a price source that refuses this server, or does not answer, refuses it for the next symbol too. Nobody asks it again for `ms`, so the
 * reader goes straight to the next source: before, one cold World briefing sent 157 requests, 134 of them to two sources that said no each time.
 * Kept per instance. `after`: how many silences in a row count as a refusal (one slow answer is no reason to leave a good source).
 */
export class SourceRest {
  private spokeAt = 0;
  private silent = 0;
  private until = 0;
  constructor(
    private readonly ms: number,
    private readonly after = 1,
  ) {}
  get on(): boolean {
    return Date.now() < this.until;
  }
  /** It said no to this server. */
  refused(): void {
    this.silent = 0;
    this.until = Date.now() + this.ms;
  }
  /** Nobody answered, or the server behind it failed. */
  unanswered(): void {
    if (++this.silent >= this.after) this.refused();
  }
  /**
   * A request waited its whole time, from `since` on (V_63). If the source answered nobody in that time it is silent, not slow: the next
   * request would wait as long again. One silent Yahoo held a cold World briefing for over 40 seconds, one silent Eastmoney for 34.
   */
  waitedOut(since: number): void {
    if (this.spokeAt >= since) return this.unanswered();
    this.silent = 0;
    this.until = Math.max(this.until, Date.now() + Math.min(this.ms, SILENT_REST_MS));
  }
  answered(): void {
    this.spokeAt = Date.now();
    this.silent = 0;
  }
  /** Tests only. */
  clear(): void {
    this.silent = this.until = this.spokeAt = 0;
  }
}

/** Shorter than after a refusal: a line that broke for a moment is no reason to leave a good source for long. */
const SILENT_REST_MS = 30_000;
/** The longest wait for a price source. A healthy one answers within a second (V_59, V_63). */
export const PRICE_WAIT_MS = 6000;
/** Our own limit ended the request (AbortSignal.timeout), not the other side. */
export const timedOut = (e: unknown): boolean => (e as Error | null)?.name === "TimeoutError";

/** "Not you" (403) and "not so fast" (429) are about this server, whatever was asked. */
export const refuses = (status: number): boolean => status === 403 || status === 429;
