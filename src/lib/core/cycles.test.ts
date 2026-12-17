import { describe, expect, it } from "vitest";
import { addDays, diffDays, isISODate, today } from "./dates";
import { cycleStats, dayInfo, deriveCycles, derivePeriods, predict } from "./cycles";
import { DEFAULT_SETTINGS, type DayEntry, type Flow } from "./model";

function bleed(start: string, len: number, flow: Flow = "medium"): DayEntry[] {
  return Array.from({ length: len }, (_, i) => ({ date: addDays(start, i), flow, tags: [], updatedAt: 0 }));
}

describe("dates", () => {
  it("crosses DST and month ends without drift", () => {
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(addDays("2026-10-24", 3)).toBe("2026-10-27");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(diffDays("2026-01-01", "2027-01-01")).toBe(365);
  });
  it("validates dates", () => {
    expect(isISODate("2026-02-30")).toBe(false);
    expect(isISODate("2026-02-28")).toBe(true);
    expect(today(new Date(2026, 11, 17, 23, 59))).toBe("2026-12-17");
  });
});

describe("cycles", () => {
  const entries = [...bleed("2026-01-01", 5), ...bleed("2026-01-29", 4), ...bleed("2026-02-28", 5)];

  it("merges a one-day gap and ignores spotting", () => {
    const e = [...bleed("2026-01-01", 2), ...bleed("2026-01-04", 1), ...bleed("2026-01-10", 1, "spotting")];
    expect(derivePeriods(e)).toEqual([{ start: "2026-01-01", end: "2026-01-04", length: 4 }]);
  });

  it("derives cycles and stats", () => {
    const periods = derivePeriods(entries);
    const cycles = deriveCycles(periods);
    expect(cycles.map((c) => c.length)).toEqual([28, 30]);
    const s = cycleStats(cycles, periods, DEFAULT_SETTINGS);
    expect(s.basedOn).toBe(2);
    expect(s.cycleMin).toBe(28);
    expect(s.cycleMax).toBe(30);
    expect(s.cycleLength).toBe(29); // weighted 28*1 + 30*2 / 3
  });

  it("falls back to settings without history", () => {
    const periods = derivePeriods(bleed("2026-01-01", 5));
    const s = cycleStats([], periods, DEFAULT_SETTINGS);
    expect(s.cycleLength).toBe(28);
    expect(predict(periods, s, 1)[0].start).toBe("2026-01-29");
  });

  it("predicts ovulation 14 days before the next period", () => {
    const periods = derivePeriods(entries);
    const s = cycleStats(deriveCycles(periods), periods, DEFAULT_SETTINGS);
    const [p] = predict(periods, s, 3);
    expect(p.start).toBe("2026-03-29");
    expect(p.ovulation).toBe("2026-03-15");
    expect(p.fertileStart).toBe("2026-03-10");
  });

  it("describes days", () => {
    const periods = derivePeriods(entries);
    const s = cycleStats(deriveCycles(periods), periods, DEFAULT_SETTINGS);
    const preds = predict(periods, s);
    expect(dayInfo("2026-03-01", periods, s, preds)).toMatchObject({ cycleDay: 2, phase: "period", predicted: false });
    expect(dayInfo("2026-03-15", periods, s, preds)).toMatchObject({ cycleDay: 16, phase: "ovulation", daysUntilPeriod: 14 });
    expect(dayInfo("2026-03-29", periods, s, preds)).toMatchObject({ phase: "period", predicted: true });
    expect(dayInfo("2026-01-15", periods, s, preds)).toMatchObject({ cycleDay: 15, phase: "ovulation", predicted: false });
    expect(dayInfo("2025-12-01", periods, s, preds).phase).toBe("unknown");
  });
});

describe("personal luteal and excluded cycles", () => {
  const e = [...bleed("2026-01-01", 5), ...bleed("2026-01-29", 4), ...bleed("2026-03-15", 5), ...bleed("2026-04-12", 5)];
  const periods = derivePeriods(e);
  const cycles = deriveCycles(periods);
  it("leaves stats unchanged without options", () => {
    expect(cycleStats(cycles, periods, DEFAULT_SETTINGS).luteal).toBeUndefined();
  });
  it("skips excluded cycles", () => {
    const all = cycleStats(cycles, periods, DEFAULT_SETTINGS);
    const some = cycleStats(cycles, periods, DEFAULT_SETTINGS, { excluded: ["2026-01-29"] });
    expect(all.basedOn).toBe(3);
    expect(some.basedOn).toBe(2);
    expect(some.cycleLength).toBe(28);
  });
  it("places ovulation with the personal luteal length", () => {
    const st = cycleStats(cycles, periods, DEFAULT_SETTINGS, { luteal: 12 });
    expect(st.luteal).toBe(12);
    const p = predict(periods, st, 1)[0];
    expect(diffDays(p.ovulation, p.start)).toBe(12);
    expect(diffDays(predict(periods, cycleStats(cycles, periods, DEFAULT_SETTINGS), 1)[0].ovulation, p.start)).toBe(14);
  });
});
