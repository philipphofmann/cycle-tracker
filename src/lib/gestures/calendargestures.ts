import { addDays, type ISODate } from "../core/dates";

/** Movement in px before a gesture picks an axis. */
export const AXIS_SLOP = 10;
/** Hold time in ms before a long press fires. */
export const LONG_PRESS_MS = 450;
/** Horizontal distance in px that counts as a month swipe. */
export const SWIPE_MIN = 56;
/** A faster swipe may be shorter. Speed in px per ms. */
export const SWIPE_FAST = 0.5;
export const SWIPE_FAST_MIN = 28;

export type Axis = "x" | "y";

/** Returns the axis once the pointer moved more than the slop, else null. */
export function lockAxis(dx: number, dy: number, slop = AXIS_SLOP): Axis | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) <= slop) return null;
  return ax > ay ? "x" : "y";
}

/** True when the pointer left the area where a press still counts as a press. */
export function movedPastSlop(dx: number, dy: number, slop = AXIS_SLOP): boolean {
  return Math.hypot(dx, dy) > slop;
}

/** Month step for a finished horizontal swipe. A swipe to the left is +1, the next month. */
export function swipeStep(dx: number, ms: number): -1 | 0 | 1 {
  const dist = Math.abs(dx);
  const speed = dist / Math.max(ms, 1);
  const enough = dist >= SWIPE_MIN || (dist >= SWIPE_FAST_MIN && speed >= SWIPE_FAST);
  if (!enough) return 0;
  return dx < 0 ? 1 : -1;
}

/**
 * Index of the month to scroll to. `tops` are the viewport tops of the month sections in order,
 * `line` is where a month start rests after scrolling. Returns -1 when there is no target.
 */
export function targetMonthIndex(tops: number[], line: number, step: -1 | 1, tol = 8): number {
  if (!tops.length) return -1;
  let cur = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i] <= line + tol) cur = i;
  let target: number;
  if (step === 1) target = cur + 1;
  else target = tops[cur] < line - tol ? cur : cur - 1;
  return target < 0 || target >= tops.length ? -1 : target;
}

/** Days from `from` (excluded) to `to` (included), in the direction of travel. */
export function datesBetween(from: ISODate, to: ISODate): ISODate[] {
  if (from === to) return [];
  const dir = to > from ? 1 : -1;
  const out: ISODate[] = [];
  for (let d = addDays(from, dir); ; d = addDays(d, dir)) {
    out.push(d);
    if (d === to || out.length > 400) break;
  }
  return out;
}

/** Position for the preview card. Prefers above the day, falls below when the top is tight. */
export function previewPlacement(
  rect: { left: number; right: number; top: number; bottom: number },
  card: { w: number; h: number },
  view: { w: number; h: number },
  topInset = 0,
  gap = 10,
  margin = 12,
): { left: number; top: number; above: boolean } {
  const cx = (rect.left + rect.right) / 2;
  const left = Math.max(margin, Math.min(view.w - card.w - margin, cx - card.w / 2));
  const above = rect.top - gap - card.h >= topInset;
  const top = above ? rect.top - gap - card.h : Math.min(rect.bottom + gap, view.h - card.h - margin);
  return { left, top, above };
}
