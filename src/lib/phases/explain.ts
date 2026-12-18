/**
 * Short explainers for each cycle phase. Pure data, no side effects.
 * Basis: general reproductive physiology as taught in standard textbooks, for example
 * Berek & Novak's Gynecology and Speroff's Clinical Gynecologic Endocrinology and Infertility.
 * Phase length, timing and symptoms differ a lot between people and between cycles.
 * The texts stay general on purpose and give no medical advice.
 * The strings are English keys. Views wrap them with t().
 */
import type { Phase } from "../core/cycles";

export type ExplainPhase = "period" | "follicular" | "fertile" | "ovulation" | "luteal";

export interface PhaseExplainer {
  phase: ExplainPhase;
  title: string;
  /** Two or three short sentences on what usually happens in the body. */
  body: string[];
  /** Two common experiences. */
  experiences: [string, string];
}

export const PHASE_EXPLAINERS: Record<ExplainPhase, PhaseExplainer> = {
  period: {
    phase: "period",
    title: "Period",
    body: [
      "The uterine lining sheds and leaves the body as bleeding.",
      "Estrogen and progesterone are at their lowest levels of the cycle.",
      "Bleeding often lasts three to seven days.",
    ],
    experiences: [
      "Many people feel cramps in the lower belly or back.",
      "Energy is often lower, especially on the first days.",
    ],
  },
  follicular: {
    phase: "follicular",
    title: "Follicular phase",
    body: [
      "It starts on the first day of the period and lasts until ovulation.",
      "The brain signals the ovaries to ripen follicles, and one usually becomes the dominant one.",
      "Rising estrogen rebuilds the uterine lining.",
    ],
    experiences: [
      "Many people notice more energy and a brighter mood as the period ends.",
      "Cervical fluid often changes from dry or sticky to creamy.",
    ],
  },
  fertile: {
    phase: "fertile",
    title: "Fertile window",
    body: [
      "Pregnancy is possible on the five days before ovulation and on the day of ovulation.",
      "Sperm can survive for up to about five days in fertile cervical fluid.",
      "The app estimates this window from your past cycles, so the real timing can differ.",
    ],
    experiences: [
      "Cervical fluid often becomes clear, wet and stretchy.",
      "Some people notice more desire for sex.",
    ],
  },
  ovulation: {
    phase: "ovulation",
    title: "Ovulation",
    body: [
      "A surge of luteinizing hormone usually makes the ovary release an egg.",
      "The egg can be fertilized for about 12 to 24 hours.",
      "The day varies between people and between cycles, so the app shows it as likely.",
    ],
    experiences: [
      "Some people feel a brief one-sided twinge in the lower belly.",
      "Resting body temperature often rises slightly a day or so afterward.",
    ],
  },
  luteal: {
    phase: "luteal",
    title: "Luteal phase",
    body: [
      "The empty follicle becomes the corpus luteum and releases progesterone.",
      "Progesterone prepares the uterine lining for a possible pregnancy.",
      "If there is no pregnancy, hormone levels fall and the next period begins.",
    ],
    experiences: [
      "Many people notice tender breasts, bloating or changes in mood in the last days.",
      "Sleep and appetite often change.",
    ],
  },
};

/** The explainer for a phase, or null for phases without one, such as late or unknown. */
export function explainerFor(phase: Phase): PhaseExplainer | null {
  return phase in PHASE_EXPLAINERS ? PHASE_EXPLAINERS[phase as ExplainPhase] : null;
}

/** Every English string of every explainer, for the translation check. */
export function explainerStrings(): string[] {
  return Object.values(PHASE_EXPLAINERS).flatMap((e) => [e.title, ...e.body, ...e.experiences]);
}
