// Cycle health notes. Pure logic, no UI and no storage.
//
// Sources and how this file uses them
//
// 1. FIGO system 1 for normal uterine bleeding (Munro et al., Int J Gynaecol Obstet 2018,
//    "The two FIGO systems for normal and abnormal uterine bleeding symptoms").
//    - Frequency: normal 24 to 38 days. Under 24 is "frequent", over 38 is "infrequent".
//    - Regularity: shortest to longest cycle differs by up to 7 to 9 days. FIGO gives 7 days for ages
//      26 to 41 and 9 days for ages 18 to 25 and 42 to 45. The app does not know the age.
//      It uses the wider 9 days, so it only speaks up when the spread is clearly larger.
//    - Duration of bleeding: normal up to 8 days.
//    - Absent: no bleeding for 90 days or more.
// 2. ACOG Committee Opinion 651 (2015), menstruation as a vital sign. It lists a cycle of 21 to 45 days
//    for adolescents and up to 8 days of bleeding. ACOG uses the same adult range of 24 to 38 days
//    as FIGO in its later guidance. This file follows the stricter FIGO adult range.
//    These numbers come from memory of the guidance and were not re-read online. Check them
//    against the papers before a release.
//
// Uncertain values. These are the app's own rules, not published numbers.
// - Heavy flow. FIGO and ACOG define heavy bleeding by how it affects life, or by more than 80 ml.
//   Neither names a count of days. The app flags 4 or more days logged as heavy in one period.
// - Spotting between periods. The guidance has no cutoff. The app flags it when spotting days
//   outside a period fall in a third of the cycles or more, and in at least 2 cycles.
// - "Recurring". One odd cycle is common, so length and duration notes need 2 or more cycles,
//   or the most recent cycle.
//
// Modes
// - Pregnancy with a pregnancy set up. Every check is hidden. A missing period is expected.
// - Perimenopause. Longer, shorter and uneven cycles are the normal pattern, so the length,
//   spread and 90 day checks are hidden. Period duration, heavy flow and spotting stay,
//   because heavy or long bleeding in this phase is worth a mention at a check-up.
// - Track and conceive use all checks.
//
// Wording. Notes describe numbers. They never name a condition and never diagnose.

import { addDays, diffDays, type ISODate } from "../core/dates";
import type { Cycle, Period } from "../core/cycles";
import type { DayEntry, Mode } from "../core/model";
import { t } from "../i18n/index.svelte";

export const MIN_CYCLES = 3;
export const MAX_CYCLES = 12;
export const LENGTH_MIN = 24;
export const LENGTH_MAX = 38;
export const SPREAD_MAX = 9;
export const PERIOD_MAX = 8;
export const GAP_DAYS = 90;
export const HEAVY_DAYS = 4;
/** Spotting this close to a period edge belongs to the period. */
const EDGE = 2;

export type CheckId = "length" | "spread" | "duration" | "gap" | "heavy" | "spotting";

export interface HealthNote {
  id: CheckId;
  title: string;
  text: string;
  /** A calm line on when to talk to a doctor. */
  doctor: string;
}

export interface HealthInput {
  entries: DayEntry[];
  cycles: Cycle[];
  periods: Period[];
  /** Start dates of cycles the user left out. */
  excluded: string[];
  today: ISODate;
  mode: Mode;
  /** True when a pregnancy is set up. */
  pregnant: boolean;
}

export type HealthResult =
  | { status: "hidden"; reason: string }
  | { status: "needs-more"; have: number; need: number; text: string }
  | { status: "ok"; checked: number; line: string; adapted?: string }
  | { status: "notes"; checked: number; notes: HealthNote[]; adapted?: string };

/** Which checks run in a mode. */
export function checksFor(mode: Mode, pregnant: boolean): CheckId[] {
  if (pregnant) return [];
  if (mode === "perimenopause") return ["duration", "heavy", "spotting"];
  return ["length", "spread", "duration", "gap", "heavy", "spotting"];
}

/** The completed cycles to check. Newest last. */
export function usableCycles(cycles: Cycle[], excluded: string[]): Cycle[] {
  return cycles.filter((c) => !excluded.includes(c.start)).slice(-MAX_CYCLES);
}

const recurring = (hits: Cycle[], all: Cycle[]) =>
  hits.length >= 2 || (hits.length === 1 && hits[0] === all[all.length - 1]);

const many = (count: number, total: number) => count >= 2 && count >= Math.ceil(total / 3);

export function checkHealth(input: HealthInput): HealthResult {
  const { mode, pregnant } = input;
  const run = new Set(checksFor(mode, pregnant));
  if (pregnant) return { status: "hidden", reason: t("Cycle notes are paused during pregnancy.") };

  const cycles = usableCycles(input.cycles, input.excluded);
  if (cycles.length < MIN_CYCLES) {
    const need = MIN_CYCLES - cycles.length;
    return {
      status: "needs-more",
      have: cycles.length,
      need,
      text: need === 1
        ? t("Cycle notes need {min} completed cycles. Log 1 more period to see them.", { min: MIN_CYCLES })
        : t("Cycle notes need {min} completed cycles. Log {need} more periods to see them.", { min: MIN_CYCLES, need }),
    };
  }

  const notes: HealthNote[] = [];
  const n = cycles.length;

  if (run.has("length")) {
    const hits = cycles.filter((c) => c.length < LENGTH_MIN || c.length > LENGTH_MAX);
    if (recurring(hits, cycles)) {
      notes.push({
        id: "length",
        title: t("Cycle length outside the usual range"),
        text: t("{hits} of your last {n} cycles lasted fewer than {min} or more than {max} days. The usual range for adults is {min} to {max} days.", { hits: hits.length, n, min: LENGTH_MIN, max: LENGTH_MAX }),
        doctor: t("If this keeps happening, mention it at your next check-up."),
      });
    }
  }

  if (run.has("spread")) {
    const lens = cycles.map((c) => c.length);
    const spread = Math.max(...lens) - Math.min(...lens);
    if (spread > SPREAD_MAX) {
      notes.push({
        id: "spread",
        title: t("Cycle length varies a lot"),
        text: t("Your shortest cycle lasted {short} days and your longest {long} days. That is {spread} days apart. Up to {max} days is usual.", { short: Math.min(...lens), long: Math.max(...lens), spread, max: SPREAD_MAX }),
        doctor: t("If your cycles stay this uneven for a few months, mention it at a check-up."),
      });
    }
  }

  if (run.has("duration")) {
    const hits = cycles.filter((c) => c.periodLength > PERIOD_MAX);
    if (recurring(hits, cycles)) {
      notes.push({
        id: "duration",
        title: t("Long periods"),
        text: t("{hits} of your last {n} cycles had bleeding for more than {max} days.", { hits: hits.length, n, max: PERIOD_MAX }),
        doctor: t("If long periods continue, mention it at your next check-up."),
      });
    }
  }

  if (run.has("gap")) {
    const last = input.periods[input.periods.length - 1];
    if (last) {
      const since = diffDays(last.start, input.today);
      if (since >= GAP_DAYS) {
        notes.push({
          id: "gap",
          title: t("No period for a long time"),
          text: t("Your last logged period started {n} days ago.", { n: since }),
          doctor: t("If you are not pregnant, talk to a doctor or midwife. A pregnancy test is a simple first step if one could apply."),
        });
      }
    }
  }

  if (run.has("heavy")) {
    const hits = cycles.filter((c) => {
      let heavy = 0;
      for (let i = 0; i < c.periodLength; i++) if (input.entries.some((e) => e.date === addDays(c.start, i) && e.flow === "heavy")) heavy++;
      return heavy >= HEAVY_DAYS;
    });
    if (many(hits.length, n)) {
      notes.push({
        id: "heavy",
        title: t("Many heavy days"),
        text: t("In {hits} of your last {n} cycles you logged heavy flow on {days} or more days.", { hits: hits.length, n, days: HEAVY_DAYS }),
        doctor: t("Talk to a doctor if heavy flow disrupts your day, if you soak a pad or tampon every hour for several hours, or if you feel dizzy or very tired."),
      });
    }
  }

  if (run.has("spotting")) {
    const edges = input.periods.map((p) => [addDays(p.start, -EDGE), addDays(p.end, EDGE)] as const);
    const spots = input.entries.filter((e) => e.flow === "spotting" && !edges.some(([a, b]) => e.date >= a && e.date <= b));
    const hits = cycles.filter((c) => spots.some((e) => e.date >= c.start && e.date < addDays(c.start, c.length)));
    if (many(hits.length, n)) {
      notes.push({
        id: "spotting",
        title: t("Spotting between periods"),
        text: t("You logged spotting outside your period in {hits} of your last {n} cycles.", { hits: hits.length, n }),
        doctor: t("If it keeps happening, or you also have pain, mention it at your next check-up."),
      });
    }
  }

  const adapted = mode === "perimenopause" ? t("Changes in cycle length are common in perimenopause, so those checks are off.") : undefined;
  if (notes.length === 0) {
    return { status: "ok", checked: n, line: t("Your cycles are within the usual range."), ...(adapted ? { adapted } : {}) };
  }
  return { status: "notes", checked: n, notes, ...(adapted ? { adapted } : {}) };
}
