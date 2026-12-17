import { describe, expect, it } from "vitest";
import { forecast, joinLabels, lineText } from "./forecast";
import { addDays } from "../core/dates";
import type { Period } from "../core/cycles";
import type { DayEntry } from "../core/model";

const start0 = "2026-01-01";
function build(nCycles: number, tagsAt: (cycle: number) => Record<number, string[]> | object) {
  const periods: Period[] = [];
  const entries: DayEntry[] = [];
  let s = start0;
  for (let c = 0; c <= nCycles; c++) {
    periods.push({ start: s, end: addDays(s, 4), length: 5 });
    for (let i = 0; i < 5; i++) entries.push({ date: addDays(s, i), flow: "medium", tags: [], updatedAt: 0 });
    for (const [day, tags] of Object.entries(tagsAt(c) as Record<number, string[]>)) entries.push({ date: addDays(s, +day - 1), tags, updatedAt: 0 });
    s = addDays(s, 28);
  }
  return { periods, entries, cur: periods[periods.length - 1].start };
}

describe("forecast", () => {
  it("shows nothing below 3 complete cycles", () => {
    const { periods, entries, cur } = build(2, () => ({ 10: ["pain.cramps"] }));
    expect(forecast(entries, periods, addDays(cur, 8)).lines).toEqual([]);
  });
  it("finds a tag that recurs on the same cycle day", () => {
    const { periods, entries, cur } = build(4, () => ({ 10: ["pain.cramps"] }));
    const f = forecast(entries, periods, addDays(cur, 8));
    expect(f.cycles).toBe(4);
    expect(f.lines).toHaveLength(1);
    expect(f.lines[0]).toMatchObject({ offset: 1, tags: ["pain.cramps"], strong: true });
    expect(lineText(f.lines[0])).toBe("Cramps likely tomorrow");
  });
  it("needs at least half of the cycles", () => {
    const some = build(4, (c) => (c < 2 ? { 10: ["body.bloating"] } : {}));
    expect(forecast(some.entries, some.periods, addDays(some.cur, 8)).lines[0].strong).toBe(false);
    const few = build(4, (c) => (c < 1 ? { 10: ["body.bloating"] } : {}));
    expect(forecast(few.entries, few.periods, addDays(few.cur, 8)).lines).toEqual([]);
  });
  it("ignores tags that are not symptoms", () => {
    const { periods, entries, cur } = build(4, () => ({ 10: ["sex.high_drive", "mood.happy"] }));
    expect(forecast(entries, periods, addDays(cur, 8)).lines).toEqual([]);
  });
  it("uses the predicted next period for cycle day 1", () => {
    const { periods, entries, cur } = build(4, () => ({ 1: ["pain.cramps"] }));
    const today = addDays(cur, 27);
    const f = forecast(entries, periods, today, addDays(cur, 28));
    expect(f.lines.map((l) => l.offset)).toEqual([1]);
  });
  it("joins labels", () => {
    expect(joinLabels(["Cramps", "Low energy", "Bloating"])).toBe("Cramps, low energy and bloating");
    expect(joinLabels(["Cramps", "Bloating"])).toBe("Cramps and bloating");
  });
});
