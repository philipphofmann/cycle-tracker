import { diffDays, type ISODate } from "../core/dates";
import type { Period } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { t, i18n } from "../i18n/index.svelte";

export const GRID_DAYS = 35;
export const MAX_ROWS = 8;
export const MAX_SENTENCES = 3;
/** Completed cycles needed before the view shows patterns. */
export const MIN_CYCLES = 2;
/** Cycles longer than this are gaps in logging, not cycles. */
const MAX_CYCLE = 90;
/** Tags about sex, tests, medication and activity are not symptoms. */
const NOT_SYMPTOM_PREFIX = ["sex.", "tests.", "meds.", "activity."];
/** Neutral choices are not symptoms either. */
const NOT_SYMPTOM = new Set(["discharge.none", "energy.normal", "digestion.great", "sleep.good"]);

export function isSymptomTag(id: string): boolean {
  return !NOT_SYMPTOM.has(id) && !NOT_SYMPTOM_PREFIX.some((p) => id.startsWith(p));
}

export interface PatternRow {
  id: string;
  /** Cycles with the tag on at least one day of the grid. */
  cycles: number;
  /** Total tagged days. Used to rank rows. */
  total: number;
  /** Per cycle day, index 0 is day 1. Number of cycles with the tag on that day. */
  hits: number[];
  /** Per cycle day. Share from 0 to 1 of the cycles that reached that day. */
  share: number[];
  /** Per cycle, the days with the tag. */
  perCycle: Set<number>[];
}

export interface PatternWindow { from: number; to: number; hit: number; of: number }

export interface Patterns {
  /** Completed cycles that count. */
  completed: number;
  /** Completed cycles plus the current one. */
  used: number;
  /** Number of cycles that reached each day. Index 0 is day 1. */
  reached: number[];
  rows: PatternRow[];
  /** Median period length in days, or null. */
  periodLength: number | null;
}

export interface PatternOptions {
  excluded?: string[];
  /** The current day. Entries after it are ignored. */
  today: ISODate;
  maxRows?: number;
  include?: (id: string) => boolean;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

interface Span { start: ISODate; length: number; periodLength: number; complete: boolean }

function spans(periods: Period[], excluded: string[], today: ISODate): Span[] {
  const out: Span[] = [];
  periods.forEach((p, i) => {
    if (excluded.includes(p.start) || p.start > today) return;
    const next = periods[i + 1];
    if (next) {
      const length = diffDays(p.start, next.start);
      if (length <= MAX_CYCLE) out.push({ start: p.start, length, periodLength: p.length, complete: true });
    } else {
      out.push({ start: p.start, length: diffDays(p.start, today) + 1, periodLength: p.length, complete: false });
    }
  });
  return out;
}

export function buildPatterns(entries: DayEntry[], periods: Period[], opts: PatternOptions): Patterns {
  const all = spans(periods, opts.excluded ?? [], opts.today);
  const current = all.filter((s) => !s.complete && s.length <= MAX_CYCLE);
  const done = all.filter((s) => s.complete);
  const list = [...done, ...current];
  const reached = Array.from({ length: GRID_DAYS }, (_, d) => list.filter((s) => s.length >= d + 1).length);
  const periodLength = median(done.map((s) => s.periodLength));
  const base = { completed: done.length, used: list.length, reached, periodLength };
  if (done.length < MIN_CYCLES) return { ...base, rows: [] };

  const index = new Map<ISODate, number>();
  list.forEach((s, i) => index.set(s.start, i));
  const include = opts.include ?? isSymptomTag;
  const byTag = new Map<string, Set<number>[]>();
  const starts = list.map((s) => s.start);
  for (const e of entries) {
    if (e.tags.length === 0 || e.date > opts.today) continue;
    // Latest cycle start on or before the date.
    let ci = -1;
    for (let i = 0; i < starts.length; i++) if (starts[i] <= e.date) ci = i; 
    if (ci < 0) continue;
    const day = diffDays(starts[ci], e.date) + 1;
    if (day > GRID_DAYS || day > list[ci].length) continue;
    for (const id of new Set(e.tags)) {
      if (!include(id)) continue;
      let per = byTag.get(id);
      if (!per) { per = list.map(() => new Set<number>()); byTag.set(id, per); }
      per[ci].add(day);
    }
  }
  const rows: PatternRow[] = [...byTag.entries()].map(([id, perCycle]) => {
    const hits = Array.from({ length: GRID_DAYS }, (_, d) => perCycle.filter((s) => s.has(d + 1)).length);
    const share = hits.map((h, d) => (reached[d] ? h / reached[d] : 0));
    return {
      id,
      cycles: perCycle.filter((s) => s.size > 0).length,
      total: perCycle.reduce((a, s) => a + s.size, 0),
      hits,
      share,
      perCycle,
    };
  });
  rows.sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
  return { ...base, rows: rows.slice(0, opts.maxRows ?? MAX_ROWS) };
}

/**
 * The day window where a tag clusters. Starts at the day with the highest share and grows
 * to neighbours with at least half of that share. Returns null when no day repeats.
 */
export function peakWindow(row: PatternRow, reached: number[]): PatternWindow | null {
  let peak = -1, best = 0;
  row.share.forEach((s, i) => { if (row.hits[i] >= 2 && s > best) { best = s; peak = i; } });
  if (peak < 0) return null;
  const ok = (i: number) => row.hits[i] >= 2 && row.share[i] >= best / 2;
  let a = peak, b = peak;
  while (a > 0 && ok(a - 1) && peak - (a - 1) < 7) a--;
  while (b < GRID_DAYS - 1 && ok(b + 1) && b + 1 - peak < 7) b++;
  const hit = row.perCycle.filter((s) => { for (let d = a + 1; d <= b + 1; d++) if (s.has(d)) return true; return false; }).length;
  return { from: a + 1, to: b + 1, hit, of: reached[a] };
}

export function dayRange(from: number, to: number): string {
  return from === to ? t("day {n}", { n: from }) : t("day {from} to {to}", { from, to });
}

/** Lowercase the first letter unless the word is an acronym such as PMS. German nouns keep their capital. */
export function lowerLabel(label: string): string {
  if (i18n.lang === "de") return label;
  return label.length > 1 && label[1] === label[1].toUpperCase() && label[1] !== label[1].toLowerCase()
    ? label
    : label.charAt(0).toLowerCase() + label.slice(1);
}

export function rowSentence(row: PatternRow, label: string, reached: number[], win = peakWindow(row, reached)): string {
  const name = lowerLabel(label);
  if (!win) return t("You logged {name} in {n} of {total} cycles. No single day stands out yet.", { name, n: row.cycles, total: reached[0] });
  const vars = { name, hit: win.hit, of: win.of };
  if (win.from === win.to) return t("You logged {name} on day {day} in {hit} of {of} cycles.", { ...vars, day: win.from });
  return t("You logged {name} on day {from} to {to} in {hit} of {of} cycles.", { ...vars, from: win.from, to: win.to });
}

/** Up to n sentences for the clearest patterns. */
export function topSentences(p: Patterns, labelOf: (id: string) => string, n = MAX_SENTENCES): { id: string; text: string }[] {
  return p.rows
    .map((r) => ({ r, w: peakWindow(r, p.reached) }))
    .filter((x): x is { r: PatternRow; w: PatternWindow } => !!x.w)
    .sort((a, b) => b.w.hit / b.w.of - a.w.hit / a.w.of || b.w.hit - a.w.hit || a.r.id.localeCompare(b.r.id))
    .slice(0, n)
    .map((x) => ({ id: x.r.id, text: rowSentence(x.r, labelOf(x.r.id), p.reached, x.w) }));
}

/** Typical ovulation day from confirmed ovulations, or from cycle length minus luteal phase. */
export function typicalOvulationDay(
  confirmed: { cycleStart: ISODate; date: ISODate }[],
  excluded: string[],
  fallback?: { cycleLength: number; luteal: number } | null,
): { day: number; estimated: boolean } | null {
  const days = confirmed.filter((c) => !excluded.includes(c.cycleStart)).map((c) => diffDays(c.cycleStart, c.date) + 1).filter((d) => d >= 1 && d <= GRID_DAYS);
  const m = median(days);
  if (m != null) return { day: m, estimated: false };
  if (fallback) {
    const d = fallback.cycleLength - fallback.luteal;
    if (d >= 1 && d <= GRID_DAYS) return { day: d, estimated: true };
  }
  return null;
}

export function needMoreText(completed: number): string {
  return t("Symptom patterns need at least {min} completed cycles. You have {n} so far.", { min: MIN_CYCLES, n: completed });
}
