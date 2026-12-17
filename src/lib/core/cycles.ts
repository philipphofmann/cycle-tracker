import { addDays, diffDays, type ISODate } from "./dates";
import { isBleeding, type DayEntry, type Settings } from "./model";

export interface Period { start: ISODate; end: ISODate; length: number }
export interface Cycle { start: ISODate; length: number; periodLength: number }

/** Bleeding days less than this many days apart belong to one period. */
const MERGE_GAP = 2;
/** Cycles outside this range are ignored for predictions. */
const MIN_CYCLE = 15;
const MAX_CYCLE = 90;
/** How many recent cycles feed the prediction. */
const WINDOW = 6;
/** Luteal phase length used to place ovulation before the next period. */
export const LUTEAL = 14;

export function derivePeriods(entries: Iterable<DayEntry>): Period[] {
  const days = [...entries].filter(isBleeding).map((e) => e.date).sort();
  const out: Period[] = [];
  for (const d of days) {
    const last = out[out.length - 1];
    if (last && diffDays(last.end, d) <= MERGE_GAP) {
      last.end = d;
      last.length = diffDays(last.start, d) + 1;
    } else {
      out.push({ start: d, end: d, length: 1 });
    }
  }
  return out;
}

export function deriveCycles(periods: Period[]): Cycle[] {
  const out: Cycle[] = [];
  for (let i = 0; i + 1 < periods.length; i++) {
    out.push({ start: periods[i].start, length: diffDays(periods[i].start, periods[i + 1].start), periodLength: periods[i].length });
  }
  return out;
}

export interface Stats {
  cycleLength: number;
  periodLength: number;
  /** Shortest and longest of the recent valid cycles. Equal when there is no history. */
  cycleMin: number;
  cycleMax: number;
  /** Standard deviation of recent cycle lengths in days. */
  variation: number;
  /** Number of complete cycles the numbers come from. */
  basedOn: number;
  /** Personal luteal phase length in days. Absent without confirmed ovulations. */
  luteal?: number;
}

export interface StatsOptions {
  /** Start dates of cycles to leave out of the numbers. */
  excluded?: string[];
  luteal?: number;
}

export function cycleStats(cycles: Cycle[], periods: Period[], s: Settings, opts: StatsOptions = {}): Stats {
  const skip = opts.excluded ?? [];
  const valid = cycles.filter((c) => c.length >= MIN_CYCLE && c.length <= MAX_CYCLE && !skip.includes(c.start)).slice(-WINDOW);
  const recentPeriods = periods.filter((p) => !skip.includes(p.start)).slice(-WINDOW);
  const luteal = opts.luteal;
  const periodLength = recentPeriods.length
    ? Math.round(recentPeriods.reduce((a, p) => a + p.length, 0) / recentPeriods.length)
    : s.defaultPeriodLength;
  if (valid.length === 0) {
    const L = s.defaultCycleLength;
    return { cycleLength: L, periodLength, cycleMin: L, cycleMax: L, variation: 0, basedOn: 0, ...(luteal ? { luteal } : {}) };
  }
  // Weight recent cycles more. Weights 1..n.
  let wsum = 0, acc = 0;
  valid.forEach((c, i) => { const w = i + 1; wsum += w; acc += c.length * w; });
  const mean = acc / wsum;
  const lens = valid.map((c) => c.length);
  const plain = lens.reduce((a, b) => a + b, 0) / lens.length;
  const variation = Math.sqrt(lens.reduce((a, b) => a + (b - plain) ** 2, 0) / lens.length);
  return {
    cycleLength: Math.round(mean),
    periodLength,
    cycleMin: Math.min(...lens),
    cycleMax: Math.max(...lens),
    variation: Math.round(variation * 10) / 10,
    basedOn: valid.length,
    ...(luteal ? { luteal } : {}),
  };
}

export interface PredictedCycle {
  start: ISODate;
  periodEnd: ISODate;
  ovulation: ISODate;
  fertileStart: ISODate;
  fertileEnd: ISODate;
  /** Earliest and latest likely start from the recent spread. */
  earliest: ISODate;
  latest: ISODate;
}

/** Predict the next n cycles after the last logged period. */
export function predict(periods: Period[], stats: Stats, n = 12, from?: ISODate): PredictedCycle[] {
  const last = periods[periods.length - 1];
  if (!last) return [];
  const spread = Math.max(1, Math.ceil(stats.variation));
  const luteal = stats.luteal ?? LUTEAL;
  const out: PredictedCycle[] = [];
  let start = addDays(last.start, stats.cycleLength);
  // Skip predictions that are already overdue by more than a cycle.
  if (from) while (diffDays(start, from) > stats.cycleLength) start = addDays(start, stats.cycleLength);
  for (let i = 0; i < n; i++) {
    const ovulation = addDays(start, -luteal);
    out.push({
      start,
      periodEnd: addDays(start, stats.periodLength - 1),
      ovulation,
      fertileStart: addDays(ovulation, -5),
      fertileEnd: addDays(ovulation, 1),
      earliest: addDays(start, -spread * (i + 1 > 3 ? 2 : 1)),
      latest: addDays(start, spread * (i + 1 > 3 ? 2 : 1)),
    });
    start = addDays(start, stats.cycleLength);
  }
  return out;
}

export type Phase = "period" | "follicular" | "fertile" | "ovulation" | "luteal" | "late" | "unknown";

export interface DayInfo {
  /** 1-based day of the current cycle, or null without data. */
  cycleDay: number | null;
  phase: Phase;
  predicted: boolean;
  /** Days until the next predicted period start. Negative when late. */
  daysUntilPeriod: number | null;
}

/** Describe one calendar day from logged periods and predictions. */
export function dayInfo(date: ISODate, periods: Period[], stats: Stats, preds: PredictedCycle[]): DayInfo {
  // The logged period that starts on or before the date.
  let cur: Period | undefined;
  for (const p of periods) if (p.start <= date) cur = p; else break;
  const nextLogged = periods.find((p) => p.start > date);
  const nextPred = preds.find((p) => p.start > date) ?? preds[0];

  if (cur && date <= cur.end) {
    return { cycleDay: diffDays(cur.start, date) + 1, phase: "period", predicted: false, daysUntilPeriod: null };
  }
  const predHit = preds.find((p) => date >= p.start && date <= p.periodEnd);
  if (predHit && !nextLogged) {
    return { cycleDay: diffDays(predHit.start, date) + 1, phase: "period", predicted: true, daysUntilPeriod: 0 };
  }
  // Cycle start: last logged period, or the last predicted start before the date.
  let start = cur?.start;
  let predicted = false;
  for (const p of preds) if (p.start <= date && (!start || p.start > start) && !nextLogged) { start = p.start; predicted = true; }
  if (!start) return { cycleDay: null, phase: "unknown", predicted: false, daysUntilPeriod: null };

  const cycleDay = diffDays(start, date) + 1;
  const next = nextLogged?.start ?? nextPred?.start;
  const until = next ? diffDays(date, next) : null;
  let phase: Phase;
  if (nextLogged) {
    const ov = addDays(nextLogged.start, -(stats.luteal ?? LUTEAL));
    phase = date === ov ? "ovulation" : date >= addDays(ov, -5) && date <= addDays(ov, 1) ? "fertile" : date < ov ? "follicular" : "luteal";
  } else if (!predicted && cycleDay > stats.cycleMax + 1 && cycleDay > stats.cycleLength) {
    phase = "late";
  } else {
    const p = preds.find((x) => x.start > date);
    if (!p) phase = "unknown";
    else if (date === p.ovulation) phase = "ovulation";
    else if (date >= p.fertileStart && date <= p.fertileEnd) phase = "fertile";
    else if (date < p.ovulation) phase = "follicular";
    else phase = "luteal";
    predicted = predicted || !!p;
  }
  return { cycleDay, phase, predicted: predicted && !nextLogged, daysUntilPeriod: until };
}
