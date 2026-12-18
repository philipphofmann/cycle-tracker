import type { ISODate } from "./dates";

export type Flow = "spotting" | "light" | "medium" | "heavy";

/** One logged day. Only fields the user set are present. */
export interface DayEntry {
  date: ISODate;
  flow?: Flow;
  /** Tag ids from built-in categories or custom tags, e.g. "pain.cramps". */
  tags: string[];
  /** Basal body temperature in °C. */
  bbt?: number;
  note?: string;
  /** Intensity of scaled tags by tag id. 1 is mild, 2 moderate, 3 severe. */
  intensity?: Record<string, 1 | 2 | 3>;
  updatedAt: number;
}

export type Mode = "track" | "conceive" | "pregnancy" | "perimenopause";

export interface Settings {
  /** Used until the user has two complete cycles. */
  defaultCycleLength: number;
  defaultPeriodLength: number;
  mode: Mode;
  /** Days before the predicted period when the in-app banner appears. */
  reminderLeadDays: number;
  showFertility: boolean;
  /** Days since the last export before the app suggests a backup. */
  backupNudgeDays: number;
  lastExportAt?: number;
  theme: "auto" | "light" | "dark";
}

export const DEFAULT_SETTINGS: Settings = {
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  mode: "track",
  reminderLeadDays: 2,
  showFertility: true,
  backupNudgeDays: 30,
  theme: "auto",
};

export interface CustomTag {
  id: string; // "custom.<slug>"
  label: string;
  category: string;
  createdAt: number;
}

export function isBleeding(e: DayEntry | undefined): boolean {
  return !!e?.flow && e.flow !== "spotting";
}
