import { describe, expect, it } from "vitest";
import { phaseTrends, timesWord, differenceSentence, MIN_CYCLES, TREND_PHASES } from "./trends";
import { addDays } from "../core/dates";
import type { DayEntry } from "../core/model";
import type { Period, Phase } from "../core/cycles";

const e = (date: string, tags: string[]): DayEntry => ({ date, tags, updatedAt: 0 });
const START = "2026-01-01";
const periods = (n: number): Period[] =>
  Array.from({ length: n }, (_, i) => { const s = addDays(START, i * 28); return { start: s, end: addDays(s, 4), length: 5 }; });

/** Day offset in a 28 day cycle to phase. */
const phaseOfOffset = (o: number): Phase => (o < 5 ? "period" : o < 9 ? "follicular" : o < 13 ? "fertile" : o === 13 ? "ovulation" : "luteal");
const phaseOf = (d: string): Phase => {
  const n = Math.round((new Date(d + "T12:00").getTime() - new Date(START + "T12:00").getTime()) / 864e5);
  return phaseOfOffset(((n % 28) + 28) % 28);
};

/** Each cycle logs 4 luteal days and 4 follicular days. Low energy shows up on luteal days. */
function build(cycles: number, lutealLow = 4, follicularLow = 0): DayEntry[] {
  const out: DayEntry[] = [];
  for (let c = 0; c < cycles; c++) {
    const base = addDays(START, c * 28);
    for (let i = 0; i < 4; i++) out.push(e(addDays(base, 5 + i), [i < follicularLow ? "energy.low" : i % 2 ? "energy.normal" : "energy.high"]));
    for (let i = 0; i < 4; i++) out.push(e(addDays(base, 20 + i), [i < lutealLow ? "energy.low" : "energy.high"]));
  }
  return out;
}

/** Low and high energy alternate on every logged day in both phases. */
function alike(cycles: number): DayEntry[] {
  const out: DayEntry[] = [];
  for (let c = 0; c < cycles; c++) {
    const base = addDays(START, c * 28);
    for (let i = 0; i < 4; i++) {
      out.push(e(addDays(base, 5 + i), [i % 2 ? "energy.low" : "energy.high"]));
      out.push(e(addDays(base, 20 + i), [i % 2 ? "energy.low" : "energy.high"]));
    }
  }
  return out;
}

describe("phaseTrends", () => {
  it("returns mood, energy and sleep", () => {
    const t = phaseTrends([], periods(3), phaseOf);
    expect(t.map((c) => c.id)).toEqual(["mood", "energy", "sleep"]);
    expect(t[0].rows).toEqual([]);
    expect(t[0].summary).toContain("Nothing logged");
  });

  it("counts shares per phase", () => {
    const t = phaseTrends(build(3, 4, 0), periods(3), phaseOf).find((c) => c.id === "energy")!;
    const low = t.rows.find((r) => r.id === "energy.low")!;
    expect(low.cells.luteal).toEqual({ days: 12, count: 12, rate: 1 });
    expect(low.cells.follicular).toEqual({ days: 12, count: 0, rate: 0 });
    expect(low.cells.period.rate).toBeNull();
    expect(t.phaseDays.luteal).toBe(12);
    expect(t.loggedDays).toBe(24);
    expect(t.cycles).toBe(3);
  });

  it("states a clear difference with enough cycles", () => {
    const t = phaseTrends(build(3), periods(3), phaseOf).find((c) => c.id === "energy")!;
    expect(t.difference?.tag).toBe("energy.low");
    expect(t.difference?.phase).toBe("luteal");
    expect(t.sentence).toBe("Low energy is much more common in the luteal phase.");
    expect(t.summary).toContain("Luteal 100 percent");
  });

  it("needs at least ${MIN_CYCLES} cycles", () => {
    const t = phaseTrends(build(MIN_CYCLES - 1), periods(MIN_CYCLES - 1), phaseOf).find((c) => c.id === "energy")!;
    expect(t.difference).toBeNull();
    expect(t.sentence).toMatch(/^Not enough data yet/);
  });

  it("needs the tag in 3 cycles within the phase", () => {
    // Sad shows on luteal days in 2 cycles. Calm fills the other days.
    const data: DayEntry[] = [];
    for (let c = 0; c < 3; c++) {
      const base = addDays(START, c * 28);
      for (let i = 0; i < 4; i++) {
        data.push(e(addDays(base, 5 + i), [c < 2 ? "mood.calm" : "mood.happy"]));
        data.push(e(addDays(base, 20 + i), [c < 2 ? "mood.sad" : "mood.calm"]));
      }
    }
    const t = phaseTrends(data, periods(3), phaseOf).find((c) => c.id === "mood")!;
    expect(t.cycles).toBe(3);
    expect(t.difference).toBeNull();
    expect(t.sentence).toMatch(/^Not enough data yet/);
  });

  it("reports no difference when phases look alike", () => {
    const t = phaseTrends(alike(4), periods(4), phaseOf).find((c) => c.id === "energy")!;
    expect(t.difference).toBeNull();
    expect(t.sentence).toContain("clear difference");
  });

  it("hides rates with too few days", () => {
    const t = phaseTrends([e("2026-01-07", ["mood.sad"])], periods(1), phaseOf).find((c) => c.id === "mood")!;
    expect(t.rows[0].cells.follicular.rate).toBeNull();
    expect(t.summary).toContain("too few days");
  });

  it("ignores days before the first period and unknown phases", () => {
    const t = phaseTrends([e("2025-12-20", ["mood.sad"]), e("2026-01-10", ["mood.sad"])], periods(1), (d) => (d < "2026-01-05" ? "unknown" : "late")).find((c) => c.id === "mood")!;
    expect(t.loggedDays).toBe(0);
  });

  it("ignores tags of other categories and counts a day once per tag", () => {
    const t = phaseTrends([e("2026-01-07", ["pain.cramps", "mood.sad", "mood.sad"])], periods(1), phaseOf).find((c) => c.id === "mood")!;
    expect(t.rows.map((r) => r.id)).toEqual(["mood.sad"]);
    expect(t.rows[0].total).toBe(1);
  });

  it("covers every shown phase", () => {
    expect(TREND_PHASES).toHaveLength(5);
  });
});

describe("wording", () => {
  it("maps ratios to words", () => {
    expect([1.6, 2, 2.9, 4, Infinity].map(timesWord)).toEqual([
      "more common", "about twice as common", "about three times as common", "much more common", "much more common",
    ]);
  });
  it("builds a sentence", () => {
    expect(differenceSentence({ tag: "sleep.restless", phase: "period", rate: 0.6, restRate: 0.3, ratio: 2 }, "Restless sleep"))
      .toBe("Restless sleep is about twice as common in your period.");
  });
});
