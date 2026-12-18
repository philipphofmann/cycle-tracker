import { describe, expect, it } from "vitest";
import { datesBetween, lockAxis, movedPastSlop, previewPlacement, swipeStep, targetMonthIndex } from "./calendargestures";

describe("lockAxis", () => {
  it("waits for the slop", () => expect(lockAxis(6, 6)).toBeNull());
  it("locks x", () => expect(lockAxis(14, 5)).toBe("x"));
  it("locks y", () => expect(lockAxis(-3, -12)).toBe("y"));
});

describe("movedPastSlop", () => {
  it("measures distance", () => {
    expect(movedPastSlop(5, 5)).toBe(false);
    expect(movedPastSlop(9, 9)).toBe(true);
  });
});

describe("swipeStep", () => {
  it("steps forward on a left swipe", () => expect(swipeStep(-80, 300)).toBe(1));
  it("steps back on a right swipe", () => expect(swipeStep(80, 300)).toBe(-1));
  it("ignores a short slow move", () => expect(swipeStep(-30, 400)).toBe(0));
  it("accepts a short fast flick", () => expect(swipeStep(-35, 50)).toBe(1));
});

describe("targetMonthIndex", () => {
  const line = 200;
  it("goes to the next month", () => expect(targetMonthIndex([200, 700, 1200], line, 1)).toBe(1));
  it("goes to the previous month at a month start", () => expect(targetMonthIndex([-500, 200, 700], line, -1)).toBe(0));
  it("goes to the start of this month from the middle", () => expect(targetMonthIndex([-100, 400, 900], line, -1)).toBe(0));
  it("returns -1 past the ends", () => {
    expect(targetMonthIndex([200], line, 1)).toBe(-1);
    expect(targetMonthIndex([200, 700], line, -1)).toBe(-1);
    expect(targetMonthIndex([], line, 1)).toBe(-1);
  });
});

describe("datesBetween", () => {
  it("runs forward over a month end", () => expect(datesBetween("2026-01-30", "2026-02-02")).toEqual(["2026-01-31", "2026-02-01", "2026-02-02"]));
  it("runs backward", () => expect(datesBetween("2026-03-02", "2026-02-27")).toEqual(["2026-03-01", "2026-02-28", "2026-02-27"]));
  it("is empty for one day", () => expect(datesBetween("2026-03-02", "2026-03-02")).toEqual([]));
});

describe("previewPlacement", () => {
  const view = { w: 390, h: 844 };
  const card = { w: 220, h: 120 };
  it("sits above the day", () => {
    const p = previewPlacement({ left: 100, right: 150, top: 400, bottom: 448 }, card, view);
    expect(p.above).toBe(true);
    expect(p.top).toBe(270);
  });
  it("falls below near the top", () => {
    const p = previewPlacement({ left: 100, right: 150, top: 160, bottom: 208 }, card, view, 150);
    expect(p.above).toBe(false);
    expect(p.top).toBe(218);
  });
  it("stays inside the screen", () => {
    expect(previewPlacement({ left: 0, right: 50, top: 400, bottom: 448 }, card, view).left).toBe(12);
    expect(previewPlacement({ left: 340, right: 390, top: 400, bottom: 448 }, card, view).left).toBe(158);
  });
});
