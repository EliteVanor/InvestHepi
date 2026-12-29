/**
 * V_59: a price source that refuses this server, or does not answer, refuses it for the next symbol too. Nobody asks it again for `ms`, so the
 * reader goes straight to the next source: before, one cold World briefing sent 157 requests, 134 of them to two sources that said no each time.
 * Kept per instance. `after`: how many silences in a row count as a refusal (one slow answer is no reason to leave a good source).
 */
export class SourceRest {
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
  answered(): void {
    this.silent = 0;
  }
  /** Tests only. */
  clear(): void {
    this.silent = this.until = 0;
  }
}

/** "Not you" (403) and "not so fast" (429) are about this server, whatever was asked. */
export const refuses = (status: number): boolean => status === 403 || status === 429;
