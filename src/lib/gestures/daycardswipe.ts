// Math for the day card swipe on the home screen. Pure functions, no DOM.

/** Pointer travel in px before the axis locks. */
export const LOCK_PX = 10;

/** Which way the gesture goes once it has moved far enough. null means undecided. */
export function lockAxis(dx: number, dy: number, lock = LOCK_PX): "x" | "y" | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < lock) return null;
  return Math.abs(dx) > Math.abs(dy) ? "x" : "y";
}

/** Day step for a swipe distance. A swipe to the left shows the next day. Returns 0 when the swipe is too short. */
export function swipeStep(dx: number, width: number): -1 | 0 | 1 {
  const need = Math.max(48, Math.min(120, width * 0.2));
  if (Math.abs(dx) < need) return 0;
  return dx < 0 ? 1 : -1;
}

/** True when the day can move by delta. The cycle runs from day 1 to len, the same limits as the ring. */
export function canStepDay(delta: number, day: number, len: number): boolean {
  return delta > 0 ? day < len : delta < 0 ? day > 1 : false;
}

/** Follows the finger. A drag toward a day that does not exist moves a third as far. */
export function dragOffset(dx: number, canNext: boolean, canPrev: boolean): number {
  const allowed = dx < 0 ? canNext : canPrev;
  return allowed ? dx : dx * 0.3;
}
