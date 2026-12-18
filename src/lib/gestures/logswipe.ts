/** Pure math for the day swipe in the log sheet. */

export type Axis = "x" | "y" | null;

/** Movement in px before the gesture picks an axis. */
export const LOCK_PX = 10;

/** Pick the axis once the finger has moved far enough. Returns null while undecided. */
export function lockAxis(dx: number, dy: number, threshold = LOCK_PX): Axis {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < threshold) return null;
  return ax > ay * 1.2 ? "x" : "y";
}

/** Pixels the content follows the finger. Past the limit it resists. */
export function follow(dx: number, width: number): number {
  const limit = Math.max(1, width);
  const a = Math.abs(dx);
  if (a <= limit) return dx;
  return Math.sign(dx) * (limit + (a - limit) * 0.2);
}

/**
 * Decide the step after release. Swiping left shows the next day (+1).
 * Swiping right shows the previous day (-1). A short fast flick counts too.
 * velocity is px per ms.
 */
export function stepFromSwipe(dx: number, width: number, velocity: number): -1 | 0 | 1 {
  const far = Math.abs(dx) > Math.max(1, width) * 0.28;
  const flick = Math.abs(velocity) > 0.5 && Math.abs(dx) > 40;
  if (!far && !flick) return 0;
  return dx < 0 ? 1 : -1;
}
