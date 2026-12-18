// Math for scrubbing days on the cycle ring. Pure functions, no DOM.
import { addDays, diffDays, type ISODate } from "../core/dates";

/** Keeps a day inside 1..len. */
export function clampDay(day: number, len: number): number {
  return Math.min(Math.max(1, len), Math.max(1, Math.round(day)));
}

/**
 * Cycle day under a pointer. dx and dy run from the ring center, y points down.
 * Day 1 starts at twelve o'clock and days run clockwise. Day d covers the arc from (d - 1) / len to d / len of a turn.
 */
export function pointerToDay(dx: number, dy: number, len: number): number {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const turn = ((((deg + 90) % 360) + 360) % 360) / 360;
  return clampDay(Math.floor(turn * len) + 1, len);
}

/** Angle in degrees of the middle of day d. 0 is three o'clock. Day 1 sits just right of twelve o'clock. */
export function dayAngle(day: number, len: number): number {
  return ((day - 0.5) / len) * 360 - 90;
}

/**
 * Next selected day during a drag. The pointer day is read as a step from the previous day by the shorter way round.
 * The ring does not wrap, so a drag past the last day stays on the last day, and a drag back past day 1 stays on day 1.
 */
export function scrubDay(prev: number, pointerDay: number, len: number): number {
  let delta = pointerDay - prev;
  if (delta > len / 2) delta -= len;
  else if (delta < -len / 2) delta += len;
  return clampDay(prev + delta, len);
}

export const stepDay = (cur: number, delta: number, len: number): number => clampDay(cur + delta, len);

/** True when the pointer lies within half a band width of the ring radius. */
export function inBand(dx: number, dy: number, radius: number, band: number): boolean {
  return Math.abs(Math.hypot(dx, dy) - radius) <= band / 2;
}

export const dayToDate = (cycleStart: ISODate, day: number): ISODate => addDays(cycleStart, day - 1);
export const dateToDay = (cycleStart: ISODate, date: ISODate): number => diffDays(cycleStart, date) + 1;
