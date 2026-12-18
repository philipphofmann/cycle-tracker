import { CATEGORIES, tagLabel } from "../core/tags";
import type { Phase, Period } from "../core/cycles";
import type { DayEntry } from "../core/model";
import type { ISODate } from "../core/dates";
import { t } from "../i18n/index.svelte";
import { lowerLabel } from "../patterns/patterns";

/** Phases shown in the charts, in cycle order. */
export const TREND_PHASES = ["period", "follicular", "fertile", "ovulation", "luteal"] as const;
export type TrendPhase = (typeof TREND_PHASES)[number];

/** Categories that describe how you feel on a day. */
export const TREND_CATEGORIES = ["mood", "energy", "sleep"] as const;

/** Cycles with logged days needed before a pattern is stated. */
export const MIN_CYCLES = 3;
/** Logged days needed in a phase before its rate is shown. */
export const MIN_PHASE_DAYS = 4;
/** The phase rate must be at least this many times the rate in the other phases. */
export const MIN_RATIO = 1.5;
/** The phase rate must exceed the other phases by at least this share of days. */
export const MIN_GAP = 0.15;
/** Rows shown per category. */
export const MAX_ROWS = 6;

export interface PhaseCell {
  /** Days in this phase with any tag of the category. */
  days: number;
  /** Days in this phase with this tag. */
  count: number;
  /** Share of logged days with this tag, or null with too few days. */
  rate: number | null;
}

export interface TrendRow {
  id: string;
  label: string;
  total: number;
  cells: Record<TrendPhase, PhaseCell>;
}

export interface Difference {
  tag: string;
  phase: TrendPhase;
  rate: number;
  restRate: number;
  ratio: number;
}

export interface CategoryTrend {
  id: string;
  label: string;
  rows: TrendRow[];
  /** Logged days per phase for the whole category. */
  phaseDays: Record<TrendPhase, number>;
  loggedDays: number;
  cycles: number;
  difference: Difference | null;
  /** One plain sentence about the clearest difference, or the reason there is none. */
  sentence: string;
  /** Text for screen readers. */
  summary: string;
}

const PHRASE: Record<string, string> = {
  "mood.happy": "Happiness",
  "mood.calm": "Calm",
  "mood.sensitive": "Sensitivity",
  "mood.sad": "Sadness",
  "mood.anxious": "Anxiety",
  "mood.irritable": "Irritability",
  "mood.pms": "PMS mood",
  "energy.high": "High energy",
  "energy.normal": "Normal energy",
  "energy.low": "Low energy",
  "energy.exhausted": "Exhaustion",
  "sleep.good": "Good sleep",
  "sleep.short": "Too little sleep",
  "sleep.restless": "Restless sleep",
  "sleep.insomnia": "Insomnia",
};

export const PHASE_PLACE: Record<TrendPhase, string> = {
  period: "your period",
  follicular: "the follicular phase",
  fertile: "the fertile window",
  ovulation: "the days around ovulation",
  luteal: "the luteal phase",
};

export const PHASE_SHORT: Record<TrendPhase, string> = {
  period: "Period",
  follicular: "Follicular",
  fertile: "Fertile",
  ovulation: "Ovulation",
  luteal: "Luteal",
};

const isTrendPhase = (p: Phase): p is TrendPhase => (TREND_PHASES as readonly string[]).includes(p);

export function phrase(id: string, custom: { id: string; label: string }[] = []): string {
  return id in PHRASE ? t(PHRASE[id]) : tagLabel(id, custom);
}

/** Start date of the latest period on or before the date. Periods must be sorted. */
function cycleStartOf(date: ISODate, periods: Period[]): ISODate | null {
  let cur: ISODate | null = null;
  for (const p of periods) if (p.start <= date) cur = p.start; else break;
  return cur;
}

const emptyPhases = (): Record<TrendPhase, number> => ({ period: 0, follicular: 0, fertile: 0, ovulation: 0, luteal: 0 });

export function timesWord(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio >= 3.5) return "much more common";
  if (ratio >= 2.5) return "about three times as common";
  if (ratio >= 1.75) return "about twice as common";
  return "more common";
}

export function differenceSentence(d: Difference, label: string): string {
  // The whole sentence is one key, so each language can place the parts as it needs.
  return t("{label} is " + timesWord(d.ratio) + " in " + PHASE_PLACE[d.phase] + ".", { label });
}

/** Find the tag and phase with the clearest rise over the other phases. */
export function clearestDifference(rows: TrendRow[], cycleSets: Map<string, Set<ISODate>[]>): Difference | null {
  let best: (Difference & { gap: number }) | null = null;
  for (const row of rows) {
    const sets = cycleSets.get(row.id);
    if (!sets) continue;
    TREND_PHASES.forEach((phase, i) => {
      const cell = row.cells[phase];
      if (cell.rate == null || cell.count === 0) return;
      if (sets[i].size < MIN_CYCLES) return;
      let restDays = 0, restCount = 0;
      for (const p of TREND_PHASES) if (p !== phase) { restDays += row.cells[p].days; restCount += row.cells[p].count; }
      if (restDays < MIN_PHASE_DAYS) return;
      const restRate = restCount / restDays;
      const gap = cell.rate - restRate;
      const ratio = restRate === 0 ? Infinity : cell.rate / restRate;
      if (gap < MIN_GAP || ratio < MIN_RATIO) return;
      if (!best || gap > best.gap || (gap === best.gap && row.id < best.tag)) {
        best = { tag: row.id, phase, rate: cell.rate, restRate, ratio, gap };
      }
    });
  }
  if (!best) return null;
  const { gap: _gap, ...out } = best as Difference & { gap: number };
  return out;
}

/**
 * Per category, how often each state occurs per cycle phase.
 * A rate is the share of days in the phase with a logged state of that category that carry the tag.
 * Days without any tag of the category do not count.
 */
export function phaseTrends(
  entries: DayEntry[],
  periods: Period[],
  phaseOf: (d: ISODate) => Phase,
  custom: { id: string; label: string }[] = [],
): CategoryTrend[] {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  return TREND_CATEGORIES.map((catId) => {
    const cat0 = CATEGORIES.find((c) => c.id === catId)!;
    const cat = { ...cat0, label: t(cat0.label) };
    const ids = new Set(cat.tags.map((t) => t.id));
    const phaseDays = emptyPhases();
    const counts = new Map<string, Record<TrendPhase, number>>();
    const tagCycles = new Map<string, Set<ISODate>[]>();
    const cycleSeen = new Set<ISODate>();
    let loggedDays = 0;

    for (const e of entries) {
      const tags = [...new Set(e.tags.filter((t) => ids.has(t)))];
      if (!tags.length) continue;
      const start = cycleStartOf(e.date, sorted);
      if (!start) continue;
      const phase = phaseOf(e.date);
      if (!isTrendPhase(phase)) continue;
      const pi = TREND_PHASES.indexOf(phase);
      loggedDays++;
      phaseDays[phase]++;
      cycleSeen.add(start);
      for (const t of tags) {
        let c = counts.get(t);
        if (!c) { c = emptyPhases(); counts.set(t, c); }
        c[phase]++;
        let sets = tagCycles.get(t);
        if (!sets) { sets = TREND_PHASES.map(() => new Set<ISODate>()); tagCycles.set(t, sets); }
        sets[pi].add(start);
      }
    }

    const rows: TrendRow[] = [...counts.entries()]
      .map(([id, c]) => {
        const cells = {} as Record<TrendPhase, PhaseCell>;
        for (const p of TREND_PHASES) {
          const days = phaseDays[p];
          cells[p] = { days, count: c[p], rate: days >= MIN_PHASE_DAYS ? c[p] / days : null };
        }
        return { id, label: phrase(id, custom), total: TREND_PHASES.reduce((a, p) => a + c[p], 0), cells };
      })
      .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id))
      .slice(0, MAX_ROWS);

    const cycles = cycleSeen.size;
    const difference = cycles >= MIN_CYCLES ? clearestDifference(rows, tagCycles) : null;
    let sentence: string;
    if (cycles < MIN_CYCLES) sentence = t("Not enough data yet. Log {name} in at least {n} cycles.", { name: lowerLabel(cat.label), n: MIN_CYCLES });
    else if (!difference) sentence = t("Not enough data yet to show a clear difference between phases.");
    else sentence = differenceSentence(difference, phrase(difference.tag, custom));

    const parts = rows.map((r) => {
      const cells = TREND_PHASES.filter((p) => r.cells[p].rate != null).map((p) => t("{phase} {n} percent", { phase: t(PHASE_SHORT[p]), n: Math.round(r.cells[p].rate! * 100) }));
      return cells.length ? t("{label}, {cells}", { label: r.label, cells: cells.join(", ") }) : t("{label}, too few days", { label: r.label });
    });
    const summary = rows.length
      ? t("{cat} by phase, share of logged days.", { cat: cat.label }) + " " + parts.join(". ") + ". " + sentence
      : t("{cat} by phase. Nothing logged yet.", { cat: cat.label });
    return { id: catId, label: cat.label, rows, phaseDays, loggedDays, cycles, difference, sentence, summary };
  });
}
