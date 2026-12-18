/** Pure math for dragging across the cycle history chart. */

export type Axis = "x" | "y" | null;

export const LOCK_PX = 10;

/** Decide the gesture axis once the finger moved far enough. Returns null while undecided. */
export function lockAxis(dx: number, dy: number, threshold = LOCK_PX): Axis {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < threshold) return null;
  return ax >= ay ? "x" : "y";
}

/** Row index for a pointer y position inside the chart, clamped to the rows. Rows start at rowsTop. */
export function rowFromY(y: number, rowsTop: number, rowH: number, count: number): number {
  if (count <= 0 || rowH <= 0) return -1;
  const i = Math.floor((y - rowsTop) / rowH);
  return Math.min(count - 1, Math.max(0, i));
}

/** Move a row index by a step and clamp. A missing index starts at the first row. */
export function stepRow(current: number, step: number, count: number): number {
  if (count <= 0) return -1;
  if (current < 0) return step < 0 ? count - 1 : 0;
  return Math.min(count - 1, Math.max(0, current + step));
}
