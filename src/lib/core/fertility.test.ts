import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { confirmedOvulations, detectBbtRise, personalLuteal } from "./fertility";
import type { Period } from "./cycles";
import type { DayEntry } from "./model";

const temps = (start: string, vals: number[]) => vals.map((value, i) => ({ date: addDays(start, i), value }));
const low = [36.3, 36.4, 36.35, 36.3, 36.4, 36.3];

describe("detectBbtRise", () => {
  it("finds three readings above the max of six, third 0.2 higher", () => {
    const r = detectBbtRise(temps("2026-01-01", [...low, 36.45, 36.5, 36.65]));
    expect(r).toEqual({ date: "2026-01-06", coverline: 36.4, baseStart: "2026-01-01" });
  });
  it("rejects a rise below 0.2", () => {
    expect(detectBbtRise(temps("2026-01-01", [...low, 36.45, 36.5, 36.55]))).toBeNull();
  });
  it("rejects when one of the three is not above the baseline", () => {
    expect(detectBbtRise(temps("2026-01-01", [...low, 36.5, 36.4, 36.7]))).toBeNull();
  });
  it("needs nine readings", () => {
    expect(detectBbtRise(temps("2026-01-01", [...low, 36.8, 36.8]))).toBeNull();
  });
});

const period = (start: string): Period => ({ start, end: addDays(start, 4), length: 5 });
const day = (date: string, bbt?: number, tags: string[] = []): DayEntry => ({ date, tags, bbt, updatedAt: 0 });

describe("confirmedOvulations", () => {
  const periods = [period("2026-01-01"), period("2026-01-29")];
  const rise = [...low, 36.3, 36.35, 36.3, 36.3, 36.35, 36.3, 36.3, 36.8, 36.8, 36.85];
  const entries = temps("2026-01-01", rise).map((t) => day(t.date, t.value));

  it("uses temperature", () => {
    const c = confirmedOvulations(entries, periods);
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ cycleStart: "2026-01-01", date: "2026-01-13", method: "temperature" });
  });
  it("uses the day after the last positive test", () => {
    const c = confirmedOvulations([day("2026-01-12", undefined, ["tests.ovu_pos"]), day("2026-01-13", undefined, ["tests.ovu_pos"])], periods);
    expect(c).toEqual([{ cycleStart: "2026-01-01", date: "2026-01-14", method: "test" }]);
  });
  it("lets temperature win", () => {
    const c = confirmedOvulations([...entries, day("2026-01-10", undefined, ["tests.ovu_pos"])], periods);
    expect(c[0].method).toBe("temperature");
    expect(c[0].date).toBe("2026-01-13");
  });
  it("finds nothing without signs", () => {
    expect(confirmedOvulations([day("2026-01-03")], periods)).toEqual([]);
  });
});

describe("personalLuteal", () => {
  const periods = [period("2026-01-01"), period("2026-01-29"), period("2026-02-26"), period("2026-03-26")];
  const conf = (cycleStart: string, date: string) => ({ cycleStart, date, method: "test" as const });
  it("needs two confirmed cycles", () => {
    expect(personalLuteal([conf("2026-01-01", "2026-01-13")], periods)).toBeUndefined();
  });
  it("takes the median", () => {
    // luteal 13, 12, 11 days
    const c = [conf("2026-01-01", "2026-01-13"), conf("2026-01-29", "2026-02-14"), conf("2026-02-26", "2026-03-15")];
    expect(personalLuteal(c, periods)).toBe(12);
  });
  it("clamps to 10 to 16 and skips excluded cycles", () => {
    const short = [conf("2026-01-01", "2026-01-23"), conf("2026-01-29", "2026-02-22")];
    expect(personalLuteal(short, periods)).toBe(10);
    const long = [conf("2026-01-01", "2026-01-07"), conf("2026-01-29", "2026-02-04")];
    expect(personalLuteal(long, periods)).toBe(16);
    expect(personalLuteal(long, periods, ["2026-01-01"])).toBeUndefined();
  });
});
