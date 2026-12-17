// Ovulation detection from body signs. Pure functions, no state.
import { addDays, diffDays, type ISODate } from "./dates";
import type { Period } from "./cycles";
import type { DayEntry } from "./model";

/** Positive ovulation test tag. */
export const OVU_POS = "tests.ovu_pos";
/** Temperature rise must clear the highest of the previous six readings by this much. */
export const RISE_MIN = 0.2;
export const LUTEAL_MIN = 10;
export const LUTEAL_MAX = 16;
/** The six baseline readings and three high readings must fit in this many days. */
const MAX_SPAN = 12;

export interface BbtRise {
  /** Ovulation day, one day before the first high reading. */
  date: ISODate;
  /** Highest of the six readings before the rise. */
  coverline: number;
  /** Date of the first of the six baseline readings. */
  baseStart: ISODate;
}

/** Three-over-six rule on date-sorted readings. Returns the first rise or null. */
export function detectBbtRise(readings: { date: ISODate; value: number }[]): BbtRise | null {
  const r = [...readings].sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 6; i + 2 < r.length; i++) {
    const base = r.slice(i - 6, i);
    const cover = Math.max(...base.map((x) => x.value));
    const high = r.slice(i, i + 3);
    if (!high.every((x) => x.value > cover)) continue;
    if (high[2].value - cover < RISE_MIN - 1e-9) continue;
    if (diffDays(base[0].date, high[2].date) > MAX_SPAN + 2) continue;
    return { date: addDays(high[0].date, -1), coverline: cover, baseStart: base[0].date };
  }
  return null;
}

export interface Confirmed {
  cycleStart: ISODate;
  date: ISODate;
  method: "temperature" | "test";
  coverline?: number;
  baseStart?: ISODate;
}

/** One confirmed ovulation per cycle where body signs show it. Temperature wins over tests. */
export function confirmedOvulations(entries: DayEntry[], periods: Period[], lastDay?: ISODate): Confirmed[] {
  const out: Confirmed[] = [];
  const all = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const end = lastDay ?? (all.length ? all[all.length - 1].date : "");
  periods.forEach((p, i) => {
    const stop = periods[i + 1] ? addDays(periods[i + 1].start, -1) : end;
    if (!stop || stop < p.start) return;
    const inCycle = all.filter((e) => e.date >= p.start && e.date <= stop);
    const temps = inCycle
      .filter((e) => typeof e.bbt === "number" && Number.isFinite(e.bbt))
      .map((e) => ({ date: e.date, value: e.bbt as number }));
    const rise = detectBbtRise(temps);
    if (rise) { out.push({ cycleStart: p.start, date: rise.date, method: "temperature", coverline: rise.coverline, baseStart: rise.baseStart }); return; }
    const pos = inCycle.filter((e) => e.tags.includes(OVU_POS));
    if (pos.length) {
      const day = addDays(pos[pos.length - 1].date, 1);
      if (day <= stop) out.push({ cycleStart: p.start, date: day, method: "test" });
    }
  });
  return out;
}

/** Median luteal length of completed cycles with a confirmed ovulation. Needs two. Clamped to 10 to 16 days. */
export function personalLuteal(confirmed: Confirmed[], periods: Period[], excluded: string[] = []): number | undefined {
  const lens: number[] = [];
  for (const c of confirmed) {
    if (excluded.includes(c.cycleStart)) continue;
    const i = periods.findIndex((p) => p.start === c.cycleStart);
    const next = periods[i + 1];
    if (i < 0 || !next) continue;
    lens.push(diffDays(c.date, next.start));
  }
  if (lens.length < 2) return undefined;
  lens.sort((a, b) => a - b);
  const m = lens.length >> 1;
  const med = lens.length % 2 ? lens[m] : (lens[m - 1] + lens[m]) / 2;
  return Math.min(LUTEAL_MAX, Math.max(LUTEAL_MIN, Math.round(med)));
}
