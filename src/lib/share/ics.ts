// iCalendar export for predicted periods. RFC 5545. No network. Events use stable UIDs,
// so a new import replaces the events of an earlier import.

import { t } from "../i18n/index.svelte";
import { addDays, weekdayMon, type ISODate } from "../core/dates";
import type { PredictedCycle } from "../core/cycles";
import { isDaily, type CustomReminder } from "../notify/custom";

export interface CalendarOptions {
  /** Number of predicted periods to export, 1 to 12. */
  count: number;
  /** Days before the event that the alarm rings, 0 to 14. */
  leadDays: number;
  /** Alarm time as "HH:MM". */
  alarmTime: string;
  /** Event title. Empty means the neutral default. */
  title: string;
  /** Also export the fertile windows. */
  fertile: boolean;
}

export const DEFAULT_TITLE = "Reminder";
export const DEFAULT_CALENDAR_OPTIONS: CalendarOptions = { count: 3, leadDays: 2, alarmTime: "09:00", title: "", fertile: false };

const clampInt = (v: unknown, lo: number, hi: number, fb: number): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
};

/** Accepts stored or partial data and returns valid options. */
export function normalizeOptions(o?: Partial<CalendarOptions> | null): CalendarOptions {
  const d = DEFAULT_CALENDAR_OPTIONS;
  return {
    count: clampInt(o?.count, 1, 12, d.count),
    leadDays: clampInt(o?.leadDays, 0, 14, d.leadDays),
    alarmTime: typeof o?.alarmTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.alarmTime) ? o.alarmTime : d.alarmTime,
    title: typeof o?.title === "string" ? o.title.trim().slice(0, 60) : d.title,
    fertile: o?.fertile === true,
  };
}

/** Escapes a TEXT value. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

function utf8Len(cp: number): number {
  return cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
}

/** Folds a line at 75 octets. Continuation lines start with one space. Never splits a character. */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let cur = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const n = utf8Len(ch.codePointAt(0)!);
    if (bytes + n > limit) {
      parts.push(cur);
      cur = "";
      bytes = 0;
      limit = 74;
    }
    cur += ch;
    bytes += n;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

const compact = (d: ISODate) => d.replace(/-/g, "");

function stamp(now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}T${p(now.getUTCHours())}${p(now.getUTCMinutes())}${p(now.getUTCSeconds())}Z`;
}

/**
 * Trigger for an all-day event. It starts at 00:00 of the event day.
 * The alarm rings leadDays before, at the alarm time.
 */
export function alarmTrigger(leadDays: number, alarmTime: string): string {
  const [h, m] = alarmTime.split(":").map(Number);
  const offset = leadDays * 1440 - (h * 60 + m); // minutes before the start of the day
  const sign = offset > 0 ? "-" : "";
  const abs = Math.abs(offset);
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  let out = sign + "P";
  if (days) out += days + "D";
  if (hours || mins || !days) {
    out += "T";
    if (hours) out += hours + "H";
    if (mins) out += mins + "M";
    if (!hours && !mins) out += "0M";
  }
  return out;
}

const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/**
 * Repeating events for custom reminders. Each one starts on its first matching day on or after "from".
 * The time is floating, so the calendar uses the local time zone. The alarm rings at the start.
 * The title is the text the user wrote.
 */
function customEvents(lines: string[], list: CustomReminder[], from: ISODate, dtstamp: string): void {
  for (const r of list) {
    if (!r.on) continue;
    let start = from;
    for (let n = 0; n < 7 && !r.days.includes(weekdayMon(start)); n++) start = addDays(start, 1);
    const title = escapeText(r.title);
    lines.push(
      "BEGIN:VEVENT",
      `UID:custom-${r.id}@cycle.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${compact(start)}T${r.time.replace(":", "")}00`,
      "DURATION:PT15M",
      `RRULE:FREQ=${isDaily(r) ? "DAILY" : "WEEKLY;BYDAY=" + r.days.map((d) => BYDAY[d]).join(",")}`,
      `SUMMARY:${title}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
}

const HEAD = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cycle//Reminders//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
const toText = (lines: string[]) => lines.map(foldLine).join("\r\n") + "\r\n";

/** A calendar with only the custom reminders. They repeat with no end date. */
export function buildCustomICS(list: CustomReminder[], from: ISODate, now: Date = new Date()): string {
  const lines = [...HEAD];
  customEvents(lines, list, from, stamp(now));
  lines.push("END:VCALENDAR");
  return toText(lines);
}

/** Builds the calendar text with CRLF line endings. Custom reminders are added when given. */
export function buildICS(preds: PredictedCycle[], options?: Partial<CalendarOptions>, now: Date = new Date(), custom: { list: CustomReminder[]; from: ISODate } | null = null): string {
  const o = normalizeOptions(options);
  const title = escapeText(o.title || t(DEFAULT_TITLE));
  const lines: string[] = [...HEAD];
  const dtstamp = stamp(now);
  const trigger = alarmTrigger(o.leadDays, o.alarmTime);

  const event = (kind: string, start: ISODate, endInclusive: ISODate) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${kind}-${compact(start)}@cycle.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(addDays(endInclusive, 1))}`,
      `SUMMARY:${title}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      `TRIGGER;RELATED=START:${trigger}`,
      "END:VALARM",
      "END:VEVENT",
    );
  };

  for (const p of preds.slice(0, o.count)) {
    event("period", p.start, p.start);
    if (o.fertile) event("fertile", p.fertileStart, p.fertileEnd);
  }
  if (custom) customEvents(lines, custom.list, custom.from, dtstamp);
  lines.push("END:VCALENDAR");
  return toText(lines);
}
