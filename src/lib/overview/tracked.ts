import { CATEGORIES, hiddenCategoryIds } from "../core/tags";
import type { ISODate } from "../core/dates";
import type { Period, Phase } from "../core/cycles";
import type { DayEntry, CustomTag } from "../core/model";

/** Cycles that count, the current one included. */
export const TRACKED_CYCLES = 6;
/** Days a tag needs in that time to appear. */
export const TRACKED_MIN_DAYS = 2;
/** Rows shown per category before the toggle. */
export const TRACKED_TOP = 5;
export const OTHER_CATEGORY = "other";

export interface TrackedTag {
  id: string;
  label: string;
  days: number;
  /** The phase with most logged days, or null when no day has a known phase. */
  phase: Phase | null;
}

export interface TrackedGroup {
  category: string;
  tags: TrackedTag[];
}

export interface TrackedOptions {
  today: ISODate;
  customTags?: CustomTag[];
  labelOf: (id: string) => string;
  phaseOf: (date: ISODate) => Phase;
  /** Hidden category ids. They only move a group to the end. */
  hidden?: string[] | undefined;
}

const PHASE_ORDER: Phase[] = ["period", "follicular", "fertile", "ovulation", "luteal", "late"];

/** First day of the window. It is the start of the 6th latest period, or null with fewer periods. */
export function trackedFrom(periods: Period[], today: ISODate): ISODate | null {
  const past = periods.filter((p) => p.start <= today);
  return past.length >= TRACKED_CYCLES ? past[past.length - TRACKED_CYCLES].start : null;
}

/** The phase with the most days. Ties go to the earlier phase in the cycle. */
export function topPhase(counts: Partial<Record<Phase, number>>): Phase | null {
  let best: Phase | null = null, max = 0;
  for (const p of PHASE_ORDER) {
    const n = counts[p] ?? 0;
    if (n > max) { max = n; best = p; }
  }
  return best;
}

export function summarizeTracked(entries: DayEntry[], periods: Period[], opts: TrackedOptions): TrackedGroup[] {
  const from = trackedFrom(periods, opts.today);
  const days = new Map<string, { dates: Set<ISODate>; phases: Partial<Record<Phase, number>> }>();
  for (const e of entries) {
    if (e.date > opts.today || (from && e.date < from) || e.tags.length === 0) continue;
    const phase = opts.phaseOf(e.date);
    for (const id of new Set(e.tags)) {
      let row = days.get(id);
      if (!row) { row = { dates: new Set(), phases: {} }; days.set(id, row); }
      if (row.dates.has(e.date)) continue;
      row.dates.add(e.date);
      row.phases[phase] = (row.phases[phase] ?? 0) + 1;
    }
  }
  const catOf = new Map<string, string>();
  for (const c of CATEGORIES) for (const tag of c.tags) catOf.set(tag.id, c.id);
  const known = new Set(CATEGORIES.map((c) => c.id));
  for (const t of opts.customTags ?? []) catOf.set(t.id, known.has(t.category) ? t.category : OTHER_CATEGORY);

  const groups = new Map<string, TrackedTag[]>();
  for (const [id, row] of days) {
    if (row.dates.size < TRACKED_MIN_DAYS) continue;
    const cat = catOf.get(id) ?? OTHER_CATEGORY;
    const list = groups.get(cat) ?? [];
    list.push({ id, label: opts.labelOf(id), days: row.dates.size, phase: topPhase(row.phases) });
    groups.set(cat, list);
  }
  const hidden = hiddenCategoryIds(opts.hidden);
  const order = [...CATEGORIES.map((c) => c.id), OTHER_CATEGORY];
  const rank = (c: string) => (hidden.includes(c) ? 100 : 0) + order.indexOf(c);
  return [...groups.entries()]
    .map(([category, tags]) => ({ category, tags: tags.sort((a, b) => b.days - a.days || a.label.localeCompare(b.label)) }))
    .sort((a, b) => rank(a.category) - rank(b.category));
}

