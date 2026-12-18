import type { Phase } from "../core/cycles";
import { t } from "../i18n/index.svelte";

export const PHASE_COLOR: Record<Phase, string> = {
  period: "var(--bloom)",
  follicular: "var(--mint)",
  fertile: "var(--iris)",
  ovulation: "var(--pearl)",
  luteal: "var(--apricot)",
  late: "var(--bloom-soft)",
  unknown: "var(--iris)",
};

/** Getters keep the label in step with the language. Read PHASE_LABEL[phase] when you render. */
export const PHASE_LABEL: Record<Phase, string> = {
  get period() { return t("Period"); },
  get follicular() { return t("Follicular phase"); },
  get fertile() { return t("Fertile window"); },
  get ovulation() { return t("Likely ovulation"); },
  get luteal() { return t("Luteal phase"); },
  get late() { return t("Period is late"); },
  get unknown() { return t("Log a period to start"); },
};
