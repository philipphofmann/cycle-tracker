import { describe, expect, it } from "vitest";
import { canStepDay, dragOffset, lockAxis, swipeStep } from "./daycardswipe";

describe("daycardswipe", () => {
  it("waits for 10 px before it locks", () => {
    expect(lockAxis(6, 3)).toBeNull();
    expect(lockAxis(12, 3)).toBe("x");
    expect(lockAxis(-4, 14)).toBe("y");
  });
  it("steps only after a long enough swipe", () => {
    expect(swipeStep(-30, 360)).toBe(0);
    expect(swipeStep(-80, 360)).toBe(1);
    expect(swipeStep(80, 360)).toBe(-1);
    expect(swipeStep(-50, 200)).toBe(1);
  });
  it("keeps the cycle limits", () => {
    expect(canStepDay(1, 28, 28)).toBe(false);
    expect(canStepDay(1, 27, 28)).toBe(true);
    expect(canStepDay(-1, 1, 28)).toBe(false);
    expect(canStepDay(-1, 2, 28)).toBe(true);
    expect(canStepDay(1, 40, 28)).toBe(false);
    expect(canStepDay(-1, 40, 28)).toBe(true);
  });
  it("resists a drag past the limit", () => {
    expect(dragOffset(-50, true, false)).toBe(-50);
    expect(dragOffset(-50, false, true)).toBeCloseTo(-15);
    expect(dragOffset(50, true, false)).toBeCloseTo(15);
  });
});
