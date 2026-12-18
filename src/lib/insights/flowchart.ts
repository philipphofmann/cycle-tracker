import { addDays } from "../core/dates";
import type { Cycle } from "../core/cycles";
import type { DayEntry, Flow } from "../core/model";

export const FLOW_DAYS = 8;
export const FLOW_CYCLES = 6;
export const MIN_FLOW_CYCLES = 3;

export const FLOW_RANK: Record<Flow, number> = { spotting: 1, light: 2, medium: 3, heavy: 4 };

export interface FlowCell {
  day: number;
  date: string;
  flow?: Flow;
  /** Highest pain intensity that day, 1 to 3. */
  pain?: 1 | 2 | 3;
  tags: string[];
}
export interface FlowRow { start: string; cells: FlowCell[] }

/** Highest intensity over all pain tags of one entry. A pain tag without a set intensity counts as 1. */
export function painLevel(e: DayEntry | undefined): 1 | 2 | 3 | undefined {
  if (!e) return undefined;
  let best = 0;
  for (const id of e.tags) if (id.startsWith("pain.")) best = Math.max(best, e.intensity?.[id] ?? 1);
  for (const [id, v] of Object.entries(e.intensity ?? {})) if (id.startsWith("pain.")) best = Math.max(best, v);
  return best ? (best as 1 | 2 | 3) : undefined;
}

/** The newest cycles first, one cell per period day. */
export function flowRows(cycles: Cycle[], days: Record<string, DayEntry>, n = FLOW_CYCLES, maxDay = FLOW_DAYS): FlowRow[] {
  return cycles.slice(-n).reverse().map((c) => ({
    start: c.start,
    cells: Array.from({ length: maxDay }, (_, i) => {
      const date = addDays(c.start, i);
      const e = days[date];
      return { day: i + 1, date, flow: e?.flow, pain: painLevel(e), tags: e?.tags ?? [] };
    }),
  }));
}

/** The period day with the heaviest flow in most cycles. Needs flow data in at least 3 cycles. */
export function heaviestDay(rows: FlowRow[]): number | null {
  const counts = new Map<number, number>();
  let withFlow = 0;
  for (const r of rows) {
    let best = 0, day = 0;
    for (const c of r.cells) {
      const k = c.flow ? FLOW_RANK[c.flow] : 0;
      if (k > best) { best = k; day = c.day; }
    }
    if (!day) continue;
    withFlow++;
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  if (withFlow < MIN_FLOW_CYCLES) return null;
  let out = 0, top = 0;
  for (const [d, k] of [...counts].sort((a, b) => a[0] - b[0])) if (k > top) { top = k; out = d; }
  return out;
}
