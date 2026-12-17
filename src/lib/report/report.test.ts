import { describe, expect, it } from "vitest";
import { addDays } from "../core/dates";
import { cycleStats, deriveCycles, derivePeriods, predict } from "../core/cycles";
import { DEFAULT_SETTINGS, type DayEntry } from "../core/model";
import { bbtPath, buildReport, type ReportInput } from "./report";

const day = (date: string, o: Partial<DayEntry> = {}): DayEntry => ({ date, tags: [], updatedAt: 0, ...o });
function input(days: DayEntry[]): ReportInput {
  const periods = derivePeriods(days);
  const cycles = deriveCycles(periods);
  const stats = cycleStats(cycles, periods, DEFAULT_SETTINGS);
  return { days, periods, cycles, stats, predictions: predict(periods, stats, 3), customTags: [] };
}
function bleed(start: string, n: number): DayEntry[] {
  return Array.from({ length: n }, (_, i) => day(addDays(start, i), { flow: "medium" }));
}

// Cycles: 28, 40, 20, then a last open period.
const starts = ["2026-01-01", "2026-01-29", "2026-03-10", "2026-03-30", "2026-04-27"];
const base = [...starts.flatMap((s) => bleed(s, 4))];

describe("buildReport", () => {
  it("computes averages, variation and flags", () => {
    const r = buildReport(input(base), 12);
    expect(r.cycles.map((c) => c.length)).toEqual([28, 40, 20, 28]);
    expect(r.flagged.map((c) => c.length)).toEqual([40, 20]);
    expect(r.avgCycle).toBe(29);
    expect(r.avgPeriod).toBe(4);
    expect(r.cycleMin).toBe(20);
    expect(r.cycleMax).toBe(40);
    expect(r.variation).toBeCloseTo(7.1, 1);
    expect(r.start).toBe("2026-01-01");
  });

  it("limits to the last N cycles", () => {
    const r = buildReport(input(base), 3);
    expect(r.cycles).toHaveLength(3);
    expect(r.start).toBe("2026-01-29");
  });

  it("counts symptoms with a usual phase, meds apart, and notes and bbt", () => {
    const extra = [
      day("2026-01-02", { flow: "medium", tags: ["pain.cramps", "meds.painkiller"], bbt: 36.4, note: " heavy day " }),
      day("2026-01-30", { flow: "medium", tags: ["pain.cramps", "mood.sad"], bbt: 36.6 }),
      day("2026-03-12", { tags: ["pain.cramps", "custom.x"] }),
    ];
    const days = [...base.filter((d) => !extra.some((e) => e.date === d.date)), ...extra];
    const inp = { ...input(days), customTags: [{ id: "custom.x", label: "Dizzy", category: "body", createdAt: 0 }] };
    const r = buildReport(inp, 12);
    expect(r.symptoms[0]).toMatchObject({ id: "pain.cramps", label: "Cramps", count: 3, phase: "period" });
    expect(r.symptoms.some((s) => s.id === "meds.painkiller")).toBe(false);
    expect(r.symptoms.find((s) => s.label === "Dizzy")?.count).toBe(1);
    expect(r.meds).toEqual([{ id: "meds.painkiller", label: "Painkiller", count: 1 }]);
    expect(r.bbt).toHaveLength(2);
    expect(r.notes).toEqual([{ date: "2026-01-02", text: "heavy day" }]);
  });

  it("limits symptoms to 10", () => {
    const tags = ["pain.cramps", "pain.headache", "pain.backache", "pain.breasts", "pain.joints", "mood.happy", "mood.calm", "mood.sad", "mood.anxious", "mood.pms", "energy.low", "energy.high"];
    const days = [...base.filter((d) => d.date !== "2026-01-02"), day("2026-01-02", { flow: "medium", tags })];
    expect(buildReport(input(days), 12).symptoms).toHaveLength(10);
  });

  it("is empty without cycles", () => {
    const r = buildReport(input(bleed("2026-01-01", 4)), 6);
    expect(r.cycles).toEqual([]);
    expect(r.avgCycle).toBeNull();
    expect(r.start).toBeNull();
  });
});

describe("bbtPath", () => {
  it("needs two points and scales into the box", () => {
    expect(bbtPath([{ date: "2026-01-01", value: 36.5 }], 100, 50)).toBeNull();
    const p = bbtPath([{ date: "2026-01-01", value: 36.4 }, { date: "2026-01-03", value: 36.8 }], 100, 50)!;
    expect(p.dots[0][0]).toBe(12);
    expect(p.dots[1][0]).toBe(88);
    expect(p.dots[1][1]).toBeLessThan(p.dots[0][1]);
  });
});
