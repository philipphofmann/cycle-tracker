// Custom reminders, for example "Drink water". Pure date math on "YYYY-MM-DD" strings.
// The service worker imports this file through notify/plan.ts, so it imports only core/dates.

import { addDays, weekdayMon, type ISODate } from "../core/dates";
import type { PlanItem } from "./db";

export const CUSTOM_KEY = "customReminders";
/** The most reminders the user can keep. */
export const MAX_REMINDERS = 10;
/** The plan holds this many days from today. Ten reminders then give at most 140 items. */
export const HORIZON_DAYS = 14;
export const MAX_TITLE = 40;

export interface CustomReminder {
  id: string;
  title: string;
  /** "HH:MM", 24 hours. */
  time: string;
  /** Weekdays with 0 for Monday to 6 for Sunday. Sorted, no duplicates, never empty. */
  days: number[];
  on: boolean;
}

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (v: unknown): v is string => typeof v === "string" && TIME.test(v);

export function cleanDays(v: unknown): number[] {
  if (!Array.isArray(v)) return [...ALL_DAYS];
  const days = [...new Set(v.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  return days.length ? days : [...ALL_DAYS];
}

export const cleanTitle = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE) : "");

/** Returns the valid reminders from stored data and drops broken entries. */
export function parseReminders(v: unknown): CustomReminder[] {
  if (!Array.isArray(v)) return [];
  const out: CustomReminder[] = [];
  const ids = new Set<string>();
  for (const r of v) {
    if (!r || typeof r !== "object") continue;
    const c = r as Partial<CustomReminder>;
    const title = cleanTitle(c.title);
    if (!title || !isTime(c.time) || typeof c.id !== "string" || !/^[a-z0-9]{1,12}$/.test(c.id) || ids.has(c.id)) continue;
    ids.add(c.id);
    out.push({ id: c.id, title, time: c.time, days: cleanDays(c.days), on: c.on !== false });
    if (out.length >= MAX_REMINDERS) break;
  }
  return out;
}

/** A short id that is not in use. */
export function newId(list: CustomReminder[], rand: () => number = Math.random): string {
  const used = new Set(list.map((r) => r.id));
  for (;;) {
    const id = Math.floor(rand() * 36 ** 6).toString(36).padStart(6, "0");
    if (!used.has(id)) return id;
  }
}

/** Replaces the reminder with the same id, or adds it at the end. Returns the same list when it is full. */
export function upsert(list: CustomReminder[], r: CustomReminder): CustomReminder[] {
  const i = list.findIndex((x) => x.id === r.id);
  if (i >= 0) return list.map((x, j) => (j === i ? r : x));
  return list.length >= MAX_REMINDERS ? list : [...list, r];
}

export const remove = (list: CustomReminder[], id: string): CustomReminder[] => list.filter((r) => r.id !== id);

/** True when the reminder rings on every day of the week. */
export const isDaily = (r: { days: number[] }): boolean => r.days.length === 7;

/**
 * One plan item per matching day from "from" for HORIZON_DAYS days. Reminders that are off give nothing.
 * The title is the text the user wrote. The body stays empty.
 */
export function customPlanItems(list: CustomReminder[], from: ISODate, horizon = HORIZON_DAYS): PlanItem[] {
  const out: PlanItem[] = [];
  for (const r of list) {
    if (!r.on) continue;
    for (let n = 0; n < horizon; n++) {
      const date = addDays(from, n);
      if (r.days.includes(weekdayMon(date))) out.push({ date, title: r.title, body: "", id: r.id, time: r.time });
    }
  }
  return out;
}
