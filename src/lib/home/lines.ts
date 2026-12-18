// Short texts for the home screen, shared by the ring center and the day card.
import type { DayInfo, Phase } from "../core/cycles";
import { t } from "../i18n/index.svelte";

/** One short line such as "Period in 18 days" or "Period day 2". */
export function periodLine(i: Pick<DayInfo, "phase" | "cycleDay" | "daysUntilPeriod">): string {
  const d = i.daysUntilPeriod;
  if (i.phase === "unknown") return t("Welcome");
  if (i.phase === "period") return t("Period day {n}", { n: i.cycleDay ?? 0 });
  if (i.phase === "late" || (d != null && d < 0)) {
    const n = Math.abs(d ?? 0);
    return n === 1 ? t("1 day late") : t("{n} days late", { n });
  }
  if (d == null) return "";
  if (d === 1) return t("Period tomorrow");
  return t("Period in {n} days", { n: d });
}

export type Chance = "low" | "high" | "peak";

/** Fertility chance from the phase of a predicted day. */
export function chanceOf(phase: Phase): Chance {
  return phase === "ovulation" ? "peak" : phase === "fertile" ? "high" : "low";
}

export const chanceWord = (c: Chance): string => ({ low: t("Low"), high: t("High"), peak: t("Peak") })[c];
