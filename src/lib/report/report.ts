// Statistics for the doctor report. Pure functions. No state access.

import { diffDays, type ISODate } from "../core/dates";
import { dayInfo, type Cycle, type Period, type Phase, type PredictedCycle, type Stats } from "../core/cycles";
import type { CustomTag, DayEntry } from "../core/model";
import { tagLabel } from "../core/tags";
import { t } from "../i18n/index.svelte";

export { NORMAL_MIN, NORMAL_MAX } from "../insights/calc";
import { NORMAL_MIN, NORMAL_MAX } from "../insights/calc";
export type RangeCount = 3 | 6 | 12;

export interface ReportCycle { start: ISODate; length: number; periodLength: number; flagged: boolean }
export interface SymptomRow { id: string; label: string; count: number; phase: Phase | null }
export interface BbtPoint { date: ISODate; value: number }
export interface NoteRow { date: ISODate; text: string }

export interface Report {
  start: ISODate | null;
  end: ISODate | null;
  cycles: ReportCycle[];
  avgCycle: number | null;
  avgPeriod: number | null;
  cycleMin: number | null;
  cycleMax: number | null;
  /** Standard deviation of cycle lengths in days. */
  variation: number | null;
  flagged: ReportCycle[];
  symptoms: SymptomRow[];
  bbt: BbtPoint[];
  meds: { id: string; label: string; count: number }[];
  notes: NoteRow[];
}

export interface ReportInput {
  days: DayEntry[];
  periods: Period[];
  cycles: Cycle[];
  stats: Stats;
  predictions: PredictedCycle[];
  customTags: CustomTag[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

/** Phase names used in the report text. */
export function phaseLabel(p: Phase | null): string {
  switch (p) {
    case "period": return t("Period");
    case "follicular": return t("Follicular");
    case "fertile": return t("Fertile window");
    case "ovulation": return t("Ovulation");
    case "luteal": return t("Luteal");
    case "late": return t("Late");
    default: return t("Unknown");
  }
}

function isMed(id: string, custom: CustomTag[]): boolean {
  return id.startsWith("meds.") || custom.some((c) => c.id === id && c.category === "meds");
}

export function buildReport(inp: ReportInput, count: RangeCount): Report {
  const cycles = inp.cycles.slice(-count);
  const rc: ReportCycle[] = cycles.map((c) => ({ ...c, flagged: c.length < NORMAL_MIN || c.length > NORMAL_MAX }));
  const lens = rc.map((c) => c.length);
  const avg = mean(lens);
  const variation = lens.length ? Math.sqrt(mean(lens.map((l) => (l - avg) ** 2))) : null;

  const start = cycles[0]?.start ?? null;
  let end: ISODate | null = null;
  if (start) {
    end = inp.periods[inp.periods.length - 1]?.end ?? start;
    for (const d of inp.days) if (d.date > end) end = d.date;
  }
  const inRange = start && end ? inp.days.filter((d) => d.date >= start && d.date <= end!).sort((a, b) => a.date.localeCompare(b.date)) : [];

  const counts = new Map<string, { n: number; phases: Map<Phase, number> }>();
  const medCounts = new Map<string, number>();
  for (const d of inRange) {
    const ph = dayInfo(d.date, inp.periods, inp.stats, inp.predictions).phase;
    for (const id of d.tags) {
      if (isMed(id, inp.customTags)) { medCounts.set(id, (medCounts.get(id) ?? 0) + 1); continue; }
      const e = counts.get(id) ?? { n: 0, phases: new Map() };
      e.n++;
      e.phases.set(ph, (e.phases.get(ph) ?? 0) + 1);
      counts.set(id, e);
    }
  }
  const symptoms: SymptomRow[] = [...counts.entries()]
    .map(([id, e]) => {
      let phase: Phase | null = null, best = 0;
      for (const [p, n] of e.phases) if (p !== "unknown" && n > best) { best = n; phase = p; }
      return { id, label: tagLabel(id, inp.customTags), count: e.n, phase };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 10);
  const meds = [...medCounts.entries()]
    .map(([id, count]) => ({ id, label: tagLabel(id, inp.customTags), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    start, end,
    cycles: rc,
    avgCycle: lens.length ? round1(avg) : null,
    avgPeriod: rc.length ? round1(mean(rc.map((c) => c.periodLength))) : null,
    cycleMin: lens.length ? Math.min(...lens) : null,
    cycleMax: lens.length ? Math.max(...lens) : null,
    variation: variation == null ? null : round1(variation),
    flagged: rc.filter((c) => c.flagged),
    symptoms,
    bbt: inRange.filter((d) => d.bbt != null).map((d) => ({ date: d.date, value: d.bbt! })),
    meds,
    notes: inRange.filter((d) => d.note?.trim()).map((d) => ({ date: d.date, text: d.note!.trim() })),
  };
}

/** SVG polyline points for the BBT chart. Width and height are in SVG units. */
export function bbtPath(points: BbtPoint[], w: number, h: number, pad = 12): { d: string; dots: [number, number][]; min: number; max: number } | null {
  if (points.length < 2) return null;
  const vals = points.map((p) => p.value);
  const lo = Math.floor((Math.min(...vals) - 0.05) * 10) / 10;
  const hi = Math.ceil((Math.max(...vals) + 0.05) * 10) / 10;
  const t0 = points[0].date, span = Math.max(1, diffDays(t0, points[points.length - 1].date));
  const dots = points.map((p) => [
    pad + (diffDays(t0, p.date) / span) * (w - 2 * pad),
    pad + (1 - (p.value - lo) / (hi - lo || 1)) * (h - 2 * pad),
  ] as [number, number]);
  return { d: dots.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" "), dots, min: lo, max: hi };
}
