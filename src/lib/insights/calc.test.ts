import { describe, expect, it } from "vitest";
import { summarize, isOutsideNormal, periodsMissing, symptomPattern, bbtSeries, cycleDayOf, GRID_DAYS } from "./calc";
import type { DayEntry } from "../core/model";

const e = (date: string, tags: string[] = [], bbt?: number): DayEntry => ({ date, tags, bbt, updatedAt: 0 });
const periods = [
  { start: "2026-01-01", end: "2026-01-05", length: 5 },
  { start: "2026-01-29", end: "2026-02-01", length: 4 },
];

describe("insights", () => {
  it("summarizes cycles", () => {
    expect(summarize([])).toBeNull();
    const s = summarize([
      { start: "a", length: 28, periodLength: 5 },
      { start: "b", length: 32, periodLength: 4 },
    ])!;
    expect(s).toEqual({ cycleLength: 30, periodLength: 4.5, variation: 2, count: 2 });
  });
  it("flags cycles outside 21 to 35", () => {
    expect([20, 21, 35, 36].map(isOutsideNormal)).toEqual([true, false, false, true]);
  });
  it("counts missing periods", () => {
    expect([0, 1, 2, 5].map(periodsMissing)).toEqual([2, 1, 0, 0]);
  });
  it("finds the cycle day", () => {
    expect(cycleDayOf("2025-12-31", periods)).toBeNull();
    expect(cycleDayOf("2026-01-03", periods)).toBe(3);
    expect(cycleDayOf("2026-01-30", periods)).toBe(2);
  });
  it("ranks symptoms and finds the top phase", () => {
    const entries = [e("2026-01-02", ["a", "b"]), e("2026-01-03", ["a"]), e("2026-01-15", ["a"]), e("2026-01-16", ["b"]), e("2026-01-17", ["b"])];
    const rows = symptomPattern(entries, periods, (d) => (d < "2026-01-10" ? "period" : "luteal"), 8);
    expect(rows[0].id).toBe("a");
    expect(rows[0].count).toBe(3);
    expect(rows[0].topPhase).toBe("period");
    expect(rows[0].perDay.length).toBe(GRID_DAYS);
    expect(rows[0].perDay[1]).toBe(1);
    expect(rows[1].id).toBe("b");
    expect(rows[1].topPhase).toBe("luteal");
    expect(symptomPattern(entries, periods, () => "luteal", 1)).toHaveLength(1);
  });
  it("needs 5 BBT values and marks period days", () => {
    const few = [e("2026-01-01", [], 36.4), e("2026-01-02", [], 36.4)];
    expect(bbtSeries(few, periods)).toEqual([]);
    const five = ["01", "02", "10", "11", "12"].map((d) => e("2026-01-" + d, [], 36.5));
    const s = bbtSeries(five, periods);
    expect(s.map((p) => p.period)).toEqual([true, true, false, false, false]);
  });
});
