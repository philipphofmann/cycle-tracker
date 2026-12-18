import { diffDays, type ISODate } from "../core/dates";
import type { Cycle, Period, Phase } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { t } from "../i18n/index.svelte";

// Same range as the cycle health notes. See src/lib/health/health.ts for the sources.
export { LENGTH_MIN as NORMAL_MIN, LENGTH_MAX as NORMAL_MAX } from "../health/health";
import { LENGTH_MIN as NORMAL_MIN, LENGTH_MAX as NORMAL_MAX } from "../health/health";
export const GRID_DAYS = 35;
export const TOP_TAGS = 8;
export const BBT_MIN_POINTS = 5;
/** Periods needed before cycle numbers exist. Two periods make one cycle. */
export const PERIODS_NEEDED = 2;

export interface Summary { cycleLength: number; periodLength: number; variation: number; count: number }

const round1 = (n: number) => Math.round(n * 10) / 10;

export function isOutsideNormal(length: number): boolean {
  return length < NORMAL_MIN || length > NORMAL_MAX;
}

/** Plain averages over all complete cycles. Returns null without a complete cycle. */
export function summarize(cycles: Cycle[]): Summary | null {
  if (cycles.length === 0) return null;
  const n = cycles.length;
  const lens = cycles.map((c) => c.length);
  const mean = lens.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const per = cycles.reduce((a, c) => a + c.periodLength, 0) / n;
  return { cycleLength: round1(mean), periodLength: round1(per), variation: round1(sd), count: n };
}

/** Number of periods the user still needs to log. */
export function periodsMissing(periodCount: number): number {
  return Math.max(0, PERIODS_NEEDED - periodCount);
}

export function variationSentence(sd: number): string {
  if (sd <= 2) return t("Your cycles are very regular. Length changes by about {sd} days from one cycle to the next.", { sd });
  if (sd <= 4) return t("Your cycle length changes by about {sd} days from one cycle to the next. That is common.", { sd });
  return t("Your cycle length changes by about {sd} days from one cycle to the next. Predictions get a wider range.", { sd });
}

export interface SymptomRow {
  id: string;
  count: number;
  /** Occurrences per cycle day, index 0 is cycle day 1. */
  perDay: number[];
  topPhase: Phase | null;
}

/** Cycle day of a date counted from the latest period start on or before it. */
export function cycleDayOf(date: ISODate, periods: Period[]): number | null {
  let cur: Period | undefined;
  for (const p of periods) if (p.start <= date) cur = p; else break;
  return cur ? diffDays(cur.start, date) + 1 : null;
}

export function symptomPattern(entries: DayEntry[], periods: Period[], phaseOf: (d: ISODate) => Phase, top = TOP_TAGS): SymptomRow[] {
  const rows = new Map<string, SymptomRow & { phases: Map<Phase, number> }>();
  for (const e of entries) {
    if (e.tags.length === 0) continue;
    const cd = cycleDayOf(e.date, periods);
    const phase = cd == null ? null : phaseOf(e.date);
    for (const id of e.tags) {
      let r = rows.get(id);
      if (!r) { r = { id, count: 0, perDay: Array(GRID_DAYS).fill(0), topPhase: null, phases: new Map() }; rows.set(id, r); }
      r.count++;
      if (cd != null && cd >= 1 && cd <= GRID_DAYS) r.perDay[cd - 1]++;
      if (phase && phase !== "unknown") r.phases.set(phase, (r.phases.get(phase) ?? 0) + 1);
    }
  }
  return [...rows.values()]
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))
    .slice(0, top)
    .map(({ phases, ...r }) => {
      let best: Phase | null = null, bn = 0;
      for (const [p, n] of phases) if (n > bn) { best = p; bn = n; }
      return { ...r, topPhase: best };
    });
}

export interface BbtPoint { date: ISODate; value: number; period: boolean }

/** BBT points in date order. Returns an empty list below the minimum. */
export function bbtSeries(entries: DayEntry[], periods: Period[], min = BBT_MIN_POINTS): BbtPoint[] {
  const pts = entries
    .filter((e) => typeof e.bbt === "number" && Number.isFinite(e.bbt))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => ({ date: e.date, value: e.bbt as number, period: periods.some((p) => e.date >= p.start && e.date <= p.end) }));
  return pts.length >= min ? pts : [];
}

export interface Tick { x: number; label: string }

/** Linear scale helper for charts. */
export function scale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}
