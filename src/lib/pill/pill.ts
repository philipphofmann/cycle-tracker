// Pill pack math. All dates are "YYYY-MM-DD" strings and use UTC day math from dates.ts,
// so month, year and DST changes never shift a day.

import { addDays, diffDays, isISODate, type ISODate } from "../core/dates";

export type PackType = "21+7" | "24+4" | "28";

export interface PillConfig {
  enabled: boolean;
  type: PackType;
  /** First day of the first pack. */
  start: ISODate;
  /** Usual time to take the pill, "HH:MM" in 24 hour format. */
  time: string;
}

export const PACK_TYPES: { id: PackType; label: string; hint: string }[] = [
  { id: "21+7", label: "21 + 7", hint: "21 active pills, then 7 days without pills" },
  { id: "24+4", label: "24 + 4", hint: "24 active pills, then 4 days of placebo or break" },
  { id: "28", label: "28 continuous", hint: "28 active pills, no break" },
];

export const PILL_TAKEN = "meds.pill_taken";
export const PILL_MISSED = "meds.pill_missed";

export function packSize(type: PackType): { active: number; length: number } {
  if (type === "21+7") return { active: 21, length: 28 };
  if (type === "24+4") return { active: 24, length: 28 };
  return { active: 28, length: 28 };
}

export function isTime(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

/** Returns a valid config or null for stored data that is broken. */
export function parseConfig(v: unknown): PillConfig | null {
  if (!v || typeof v !== "object") return null;
  const c = v as Partial<PillConfig>;
  if (c.type !== "21+7" && c.type !== "24+4" && c.type !== "28") return null;
  if (!isISODate(c.start) || !isTime(c.time)) return null;
  return { enabled: c.enabled !== false, type: c.type, start: c.start, time: c.time };
}

export interface PillInfo {
  /** 1 based pack number. */
  pack: number;
  /** 1 based day within the pack, 1..28. */
  day: number;
  /** True when the day has a pill to take. A break day has none. */
  active: boolean;
  /** Pill number within the pack, or null on a break day. */
  pill: number | null;
  /** Number of pills in this pack that need taking. */
  pillsInPack: number;
  /** Last day of the current break, or null when the day is active. */
  breakEnds: ISODate | null;
}

/** Info for a date, or null when the date is before the first pack. */
export function pillInfo(cfg: PillConfig, date: ISODate): PillInfo | null {
  const off = diffDays(cfg.start, date);
  if (off < 0) return null;
  const { active, length } = packSize(cfg.type);
  const pack = Math.floor(off / length) + 1;
  const day = (off % length) + 1;
  const isActive = day <= active;
  return {
    pack,
    day,
    active: isActive,
    pill: isActive ? day : null,
    pillsInPack: active,
    breakEnds: isActive ? null : addDays(date, length - day),
  };
}

/** First day of the next break after the given date, or null for continuous packs. */
export function nextBreak(cfg: PillConfig, date: ISODate): { start: ISODate; end: ISODate; inDays: number } | null {
  const { active, length } = packSize(cfg.type);
  if (active >= length) return null;
  const off = Math.max(0, diffDays(cfg.start, date));
  let pack = Math.floor(off / length);
  let start = addDays(cfg.start, pack * length + active);
  if (diffDays(date, start) <= 0) {
    pack += 1;
    start = addDays(cfg.start, pack * length + active);
  }
  return { start, end: addDays(start, length - active - 1), inDays: diffDays(date, start) };
}

export interface PackCell {
  date: ISODate;
  /** 1 based day within the pack. */
  day: number;
  active: boolean;
}

/** All 28 days of the pack that contains the date. Empty when the date is before the first pack. */
export function packCells(cfg: PillConfig, date: ISODate): PackCell[] {
  const info = pillInfo(cfg, date);
  if (!info) return [];
  const { active, length } = packSize(cfg.type);
  const first = addDays(date, 1 - info.day);
  return Array.from({ length }, (_, i) => ({ date: addDays(first, i), day: i + 1, active: i < active }));
}

export type Mark = "taken" | "missed" | null;

export function markOf(tags: readonly string[]): Mark {
  if (tags.includes(PILL_TAKEN)) return "taken";
  if (tags.includes(PILL_MISSED)) return "missed";
  return null;
}

/** Returns the tags with the pill mark replaced. Other tags and their order stay. */
export function withMark(tags: readonly string[], mark: Mark): string[] {
  const rest = tags.filter((t) => t !== PILL_TAKEN && t !== PILL_MISSED);
  if (mark === "taken") return [...rest, PILL_TAKEN];
  if (mark === "missed") return [...rest, PILL_MISSED];
  return rest;
}

/** Cycle used when the user taps a day in the grid. */
export function nextMark(m: Mark): Mark {
  return m === null ? "taken" : m === "taken" ? "missed" : null;
}

function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** True when today has a pill, it is not marked, and the usual time has passed. */
export function isOverdue(cfg: PillConfig, date: ISODate, tags: readonly string[], now: Date): boolean {
  if (!cfg.enabled) return false;
  const info = pillInfo(cfg, date);
  if (!info?.active || markOf(tags)) return false;
  return now.getHours() * 60 + now.getMinutes() >= minutes(cfg.time);
}

/** Counts of marks in the pack that contains the date. */
export function packSummary(cells: PackCell[], marks: (d: ISODate) => Mark): { taken: number; missed: number } {
  let taken = 0, missed = 0;
  for (const c of cells) {
    const m = c.active ? marks(c.date) : null;
    if (m === "taken") taken++;
    else if (m === "missed") missed++;
  }
  return { taken, missed };
}
