// Pure logic for the conceive, pregnancy and perimenopause modes.
import { addDays, addMonths, daysInMonth, diffDays, isISODate, type ISODate } from "../core/dates";
import type { Cycle } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { t } from "../i18n/index.svelte";

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- Conceive ---------- */

export interface Reading { date: ISODate; bbt: number }

export interface ThermalShift {
  /** Highest of the six low temperatures before the shift. */
  coverline: number;
  /** First of the three high days. */
  shiftStart: ISODate;
  /** The day before the first high day. The best estimate of ovulation. */
  ovulationDay: ISODate;
}

/** Third high reading must sit this far above the coverline, in °C. */
export const SHIFT_RISE = 0.2;
/** The nine readings of one check must fall inside this many days. */
const SHIFT_SPAN = 16;

/** Readings of one cycle, oldest first. Only days with a temperature count. */
export function readingsFrom(days: Record<ISODate, DayEntry>, from: ISODate, to: ISODate): Reading[] {
  const out: Reading[] = [];
  for (const e of Object.values(days)) if (e.bbt != null && e.date >= from && e.date <= to) out.push({ date: e.date, bbt: e.bbt });
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * Three-over-six rule. Three readings in a row are above the highest of the six readings before them,
 * and the third is at least 0.2 °C above that coverline. Returns the first shift found.
 */
export function thermalShift(readings: Reading[]): ThermalShift | null {
  const r = [...readings].sort((a, b) => (a.date < b.date ? -1 : 1));
  for (let i = 6; i + 2 < r.length; i++) {
    if (diffDays(r[i - 6].date, r[i + 2].date) > SHIFT_SPAN) continue;
    const cover = Math.max(...r.slice(i - 6, i).map((x) => x.bbt));
    const high = r.slice(i, i + 3);
    if (high.every((x) => x.bbt > cover) && round2(high[2].bbt - cover) >= SHIFT_RISE) {
      return { coverline: round2(cover), shiftStart: r[i].date, ovulationDay: addDays(r[i].date, -1) };
    }
  }
  return null;
}

export type FertilityLevel = "low" | "high" | "peak";

export interface FertilityInput {
  today: ISODate;
  days: Record<ISODate, DayEntry>;
  /** First day of the current cycle, or null when unknown. */
  cycleStart: ISODate | null;
  /** Predicted window for the current cycle, or null. */
  predicted: { ovulation: ISODate; fertileStart: ISODate; fertileEnd: ISODate } | null;
}

export interface Fertility {
  level: FertilityLevel;
  reasons: string[];
  shift: ThermalShift | null;
  /** Ovulation confirmed by a temperature shift in this cycle. */
  confirmedOvulation: ISODate | null;
}

const has = (days: Record<ISODate, DayEntry>, d: ISODate, tag: string) => !!days[d]?.tags.includes(tag);

export function fertilityToday(i: FertilityInput): Fertility {
  const { today, days, predicted } = i;
  const from = i.cycleStart ?? addDays(today, -40);
  const shift = thermalShift(readingsFrom(days, from, today));
  const confirmed = shift?.ovulationDay ?? null;
  const reasons: string[] = [];

  if (confirmed && today >= addDays(confirmed, 2)) {
    reasons.push(t("Your temperature rose and stayed up for three days. Ovulation most likely happened around {date}.", { date: confirmed }));
    reasons.push(t("The fertile window has closed for this cycle."));
    return { level: "low", reasons, shift, confirmedOvulation: confirmed };
  }

  const y = addDays(today, -1);
  const surgeToday = has(days, today, "tests.ovu_pos");
  const surgeRecent = has(days, y, "tests.ovu_pos");
  const surgeEarlier = has(days, addDays(today, -2), "tests.ovu_pos");
  const eggToday = has(days, today, "discharge.egg_white");
  const eggRecent = has(days, y, "discharge.egg_white");

  let level: FertilityLevel = "low";
  const raise = (l: FertilityLevel) => { if (l === "peak" || (l === "high" && level === "low")) level = l; };

  if (surgeToday) { raise("peak"); reasons.push(t("You logged a positive ovulation test today. Ovulation usually follows within 12 to 36 hours.")); }
  else if (surgeRecent) { raise("peak"); reasons.push(t("You logged a positive ovulation test yesterday. Ovulation is likely today or tomorrow.")); }
  else if (surgeEarlier) { raise("high"); reasons.push(t("You logged a positive ovulation test two days ago. The egg may still be viable today.")); }
  if (eggToday) { raise("peak"); reasons.push(t("You logged egg-white discharge today. This is the most fertile type.")); }
  else if (eggRecent) { raise("high"); reasons.push(t("You logged egg-white discharge yesterday.")); }
  if (predicted) {
    if (today === predicted.ovulation) { raise("peak"); reasons.push(t("Today is your predicted ovulation day.")); }
    else if (today >= predicted.fertileStart && today <= predicted.fertileEnd) { raise("high"); reasons.push(t("Today is inside your predicted fertile window.")); }
  }
  if (reasons.length === 0) {
    reasons.push(predicted ? t("Today is outside your predicted fertile window and you logged no fertile signs.") : t("The app has too little data for a prediction. Log your periods and, if you can, temperature."));
  }
  if (confirmed) reasons.push(t("A temperature shift points to ovulation around {date}.", { date: confirmed }));
  return { level, reasons, shift, confirmedOvulation: confirmed };
}

/* ---------- Pregnancy ---------- */

export interface Pregnancy { lmp: ISODate }
export const PREGNANCY_DAYS = 280;

export function isPregnancy(v: unknown): v is Pregnancy {
  return !!v && typeof v === "object" && isISODate((v as Pregnancy).lmp);
}

/** Naegele's rule. Add 7 days to the first day of the last period, subtract 3 months, add 1 year. */
export function dueDate(lmp: ISODate, cycleLength = 28): ISODate {
  const plus7 = addDays(lmp, 7);
  const day = Number(plus7.slice(8));
  const base = addMonths(plus7, -3);
  const [y, m] = base.split("-").map(Number);
  const clamped = Math.min(day, daysInMonth(base));
  const out = `${y + 1}-${String(m).padStart(2, "0")}-${String(clamped).padStart(2, "0")}`;
  return addDays(out, cycleLength - 28);
}

export type Trimester = 1 | 2 | 3;

export interface PregnancyInfo {
  /** Days since the first day of the last period. */
  daysIn: number;
  /** Completed weeks. */
  week: number;
  /** Days after the completed weeks, 0 to 6. */
  day: number;
  trimester: Trimester;
  dueDate: ISODate;
  /** Days until the due date. Negative after it. */
  daysLeft: number;
  /** 0 to 1 */
  progress: number;
}

export function pregnancyInfo(lmp: ISODate, today: ISODate, cycleLength = 28): PregnancyInfo {
  const daysIn = diffDays(lmp, today);
  const week = Math.floor(daysIn / 7);
  const due = dueDate(lmp, cycleLength);
  return {
    daysIn,
    week,
    day: ((daysIn % 7) + 7) % 7,
    trimester: week < 14 ? 1 : week < 28 ? 2 : 3,
    dueDate: due,
    daysLeft: diffDays(today, due),
    progress: Math.min(1, Math.max(0, daysIn / PREGNANCY_DAYS)),
  };
}

/** Why a start date is not plausible, or null when it is fine. */
export function lmpProblem(lmp: string, today: ISODate): string | null {
  if (!isISODate(lmp)) return t("Enter a valid date.");
  if (lmp > today) return t("The date is in the future.");
  if (diffDays(lmp, today) > 300) return t("That is more than 300 days ago.");
  return null;
}

/* ---------- Perimenopause ---------- */

export interface PeriInfo {
  /** Number of cycles used, up to 12. */
  cycles: number;
  meanLength: number | null;
  /** Standard deviation of cycle length in days. */
  variability: number | null;
  /** Largest change between two cycles in a row. */
  maxJump: number | null;
  /** Cycles longer than 60 days among the last 12. */
  longCycles: number;
  /** Months since the last period began, one decimal. Null without a period. */
  monthsSinceLast: number | null;
  daysSinceLast: number | null;
  /** Per month over the last 3 months. */
  perMonth: { hotFlash: number; nightSweat: number; peri: number };
  /** Logged days in the window. */
  windowDays: number;
}

export const PERI_WINDOW = 90;
export const LONG_CYCLE = 60;
const MONTH = 30.44;

export function periInfo(cycles: Cycle[], lastPeriodStart: ISODate | null, days: Record<ISODate, DayEntry>, today: ISODate): PeriInfo {
  const recent = cycles.slice(-12);
  const lens = recent.map((c) => c.length);
  const n = lens.length;
  const mean = n ? lens.reduce((a, b) => a + b, 0) / n : null;
  const sd = n && mean != null ? Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / n) : null;
  let jump: number | null = null;
  for (let i = 1; i < n; i++) jump = Math.max(jump ?? 0, Math.abs(lens[i] - lens[i - 1]));
  const since = lastPeriodStart ? Math.max(0, diffDays(lastPeriodStart, today)) : null;

  const from = addDays(today, -PERI_WINDOW + 1);
  let hot = 0, sweat = 0, peri = 0, windowDays = 0;
  for (const e of Object.values(days)) {
    if (e.date < from || e.date > today) continue;
    windowDays++;
    if (e.tags.includes("body.hot_flash")) hot++;
    if (e.tags.includes("body.night_sweat")) sweat++;
    peri += e.tags.filter((t) => t.startsWith("peri.")).length;
  }
  const perMonth = (c: number) => round1((c / PERI_WINDOW) * MONTH);
  return {
    cycles: n,
    meanLength: mean == null ? null : round1(mean),
    variability: sd == null ? null : round1(sd),
    maxJump: jump,
    longCycles: lens.filter((l) => l > LONG_CYCLE).length,
    monthsSinceLast: since == null ? null : round1(since / MONTH),
    daysSinceLast: since,
    perMonth: { hotFlash: perMonth(hot), nightSweat: perMonth(sweat), peri: perMonth(peri) },
    windowDays,
  };
}

/** One plain sentence about the cycle pattern. It is information, not a diagnosis. */
export function periSummary(p: PeriInfo): string {
  if (p.daysSinceLast != null && p.daysSinceLast >= 365) return t("It has been 12 months or more since your last period. Many guidelines call this menopause. Tell your doctor, especially if bleeding returns.");
  if (p.longCycles > 0 || (p.daysSinceLast != null && p.daysSinceLast > LONG_CYCLE)) return t("You had gaps of more than 60 days between periods. This is common in the later stage of the transition.");
  if (p.cycles < 3) return t("Log a few more periods to see how your cycle length changes.");
  if ((p.maxJump ?? 0) >= 7 || (p.variability ?? 0) >= 7) return t("Your cycle length changes by a week or more from one cycle to the next. This is common in the early stage of the transition.");
  return t("Your cycle length is fairly steady at the moment.");
}
