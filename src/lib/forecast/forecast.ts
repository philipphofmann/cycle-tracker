// Symptom forecast. Finds tags that recur on the same cycle day in at least half of the last cycles.
import { addDays, diffDays, type ISODate } from "../core/dates";
import type { Period } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { tagLabel } from "../core/tags";
import { cycleDayOf } from "../insights/calc";

export const MIN_CYCLES = 3;
export const MAX_CYCLES = 6;
export const HORIZON = 3;
export const MAX_LINES = 3;
/** Share of cycles needed for the word "likely". Below it the line says "often". */
export const STRONG = 0.75;

export interface ForecastLine {
  date: ISODate;
  /** Days from today, 1 to HORIZON. */
  offset: number;
  tags: string[];
  strong: boolean;
}

export interface Forecast { cycles: number; lines: ForecastLine[] }

/** Prefixes of tags that describe how the user feels. Other tags are actions or tests. */
const FEEL = ["pain.", "mood.", "energy.", "sleep.", "body.", "digestion.", "peri.", "custom."];
const GOOD = new Set(["mood.happy", "mood.calm", "energy.high", "energy.normal", "sleep.good", "digestion.great"]);

const LABELS: Record<string, string> = {
  "energy.low": "Low energy",
  "energy.exhausted": "Exhaustion",
  "mood.sensitive": "Sensitive mood",
  "mood.sad": "Sad mood",
  "mood.anxious": "Anxious mood",
  "mood.irritable": "Irritable mood",
  "sleep.short": "Short sleep",
  "sleep.restless": "Restless sleep",
  "body.acne": "Skin breakout",
};

export function isForecastTag(id: string): boolean {
  return FEEL.some((p) => id.startsWith(p)) && !GOOD.has(id);
}

export function forecastLabel(id: string, custom: { id: string; label: string }[] = []): string {
  return LABELS[id] ?? tagLabel(id, custom);
}

/** "Cramps", "Cramps and bloating", "Cramps, bloating and cravings". */
export function joinLabels(labels: string[]): string {
  const l = labels.map((s, i) => (i === 0 ? s : s.charAt(0).toLowerCase() + s.slice(1)));
  if (l.length <= 1) return l.join("");
  return l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
}

export function whenText(offset: number): string {
  return offset === 1 ? "tomorrow" : "in " + offset + " days";
}

export function lineText(line: ForecastLine, custom: { id: string; label: string }[] = []): string {
  const what = joinLabels(line.tags.map((t) => forecastLabel(t, custom)));
  return what + (line.strong ? " likely " : " often ") + whenText(line.offset);
}

/**
 * Looks at the last complete cycles (up to MAX_CYCLES). A tag counts for a cycle day when it was
 * logged on that day in at least half of those cycles. Returns no lines below MIN_CYCLES cycles.
 * nextStart is the predicted start of the next period. Days from it on count as cycle day 1 and up.
 */
export function forecast(entries: DayEntry[], periods: Period[], today: ISODate, nextStart?: ISODate | null): Forecast {
  const none: Forecast = { cycles: 0, lines: [] };
  if (periods.length < MIN_CYCLES + 1) return none;
  // Complete cycles run from one period start to the next. The open cycle is left out.
  const done = periods.slice(0, -1).slice(-MAX_CYCLES);
  const n = done.length;
  if (n < MIN_CYCLES) return none;
  const first = done[0].start;
  const lastEnd = periods[periods.length - 1].start;
  const need = Math.ceil(n / 2);

  // tag -> cycle day -> set of cycle indexes
  const seen = new Map<string, Map<number, Set<number>>>();
  for (const e of entries) {
    if (e.date < first || e.date >= lastEnd) continue;
    const day = cycleDayOf(e.date, periods);
    if (day == null) continue;
    const idx = done.findIndex((p, i) => e.date >= p.start && e.date < periods[i + 1].start);
    if (idx < 0) continue;
    for (const t of e.tags) {
      if (!isForecastTag(t)) continue;
      let byDay = seen.get(t);
      if (!byDay) seen.set(t, (byDay = new Map()));
      let s = byDay.get(day);
      if (!s) byDay.set(day, (s = new Set()));
      s.add(idx);
    }
  }

  const cur = periods[periods.length - 1].start;
  const lines: ForecastLine[] = [];
  for (let offset = 1; offset <= HORIZON; offset++) {
    const date = addDays(today, offset);
    const base = nextStart && nextStart > today && date >= nextStart ? nextStart : cur;
    const day = diffDays(base, date) + 1;
    const hits: { id: string; share: number }[] = [];
    for (const [id, byDay] of seen) {
      const c = byDay.get(day)?.size ?? 0;
      if (c >= need) hits.push({ id, share: c / n });
    }
    if (hits.length === 0) continue;
    hits.sort((a, b) => b.share - a.share || a.id.localeCompare(b.id));
    lines.push({ date, offset, tags: hits.slice(0, 3).map((h) => h.id), strong: hits.every((h) => h.share >= STRONG) });
  }
  return { cycles: n, lines: lines.slice(0, MAX_LINES) };
}
