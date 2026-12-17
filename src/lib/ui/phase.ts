import type { Phase } from "../core/cycles";

export const PHASE_COLOR: Record<Phase, string> = {
  period: "var(--bloom)",
  follicular: "var(--mint)",
  fertile: "var(--iris)",
  ovulation: "var(--pearl)",
  luteal: "var(--apricot)",
  late: "var(--bloom-soft)",
  unknown: "var(--iris)",
};

export const PHASE_LABEL: Record<Phase, string> = {
  period: "Period",
  follicular: "Follicular phase",
  fertile: "Fertile window",
  ovulation: "Likely ovulation",
  luteal: "Luteal phase",
  late: "Period is late",
  unknown: "Log a period to start",
};
