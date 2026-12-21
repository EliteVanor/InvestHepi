/**
 * V_33: calendar events as an iCalendar file (RFC 5545), so a phone can put a rate decision or an earnings date in
 * its own calendar. Pure. Times come as text ("14:00 ET", "14:45 ICT"); a day with no clock time is an all-day event.
 */
import { zonedToUtc } from "./markets";
import type { CalendarEvent } from "./types";

const ZONES: Record<string, string> = { ET: "America/New_York", ICT: "Asia/Ho_Chi_Minh" };
/** How long an event with a clock time lasts in the calendar. */
const LENGTH_MS = 30 * 60_000;

/** The instant an event happens, or null when only its day is known. */
export function eventStart(e: Pick<CalendarEvent, "date" | "time">): Date | null {
  const m = e.time?.match(/^(\d{1,2}):(\d{2}) (ET|ICT)$/);
  return m ? zonedToUtc(e.date, Number(m[1]) * 60 + Number(m[2]), ZONES[m[3]]) : null;
}

const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const day = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86400_000).toISOString().slice(0, 10);

/** Lines are at most 75 bytes; a longer one goes on after CRLF and a space, never inside a character. */
export function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    if (size + n > 74) {
      out.push(cur);
      cur = "";
      size = 0;
    }
    cur += ch;
    size += n;
  }
  return [...out, cur].join("\r\n ");
}

export function icsFile(events: CalendarEvent[], o: { title: (e: CalendarEvent) => string; when: (e: CalendarEvent) => string; url?: string; now: Date }): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//InvestHepi//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of events) {
    const start = eventStart(e);
    const title = o.title(e);
    const note = [e.ticker, start ? "" : o.when(e), o.url].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      // The same event keeps its id, so adding it twice updates it instead of doubling it.
      `UID:${day(e.date)}-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}@investhepi`,
      `DTSTAMP:${stamp(o.now)}`,
      ...(start ? [`DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + LENGTH_MS))}`] : [`DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(nextDay(e.date))}`]),
      `SUMMARY:${text(title)}`,
      ...(note ? [`DESCRIPTION:${text(note)}`] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
