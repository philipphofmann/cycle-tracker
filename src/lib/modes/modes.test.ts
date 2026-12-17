import { describe, expect, it } from "vitest";
import { addDays, diffDays } from "../core/dates";
import type { DayEntry } from "../core/model";
import { dueDate, fertilityToday, lmpProblem, periInfo, periSummary, pregnancyInfo, readingsFrom, thermalShift } from "./modes";

const entry = (date: string, o: Partial<DayEntry> = {}): DayEntry => ({ date, tags: [], updatedAt: 0, ...o });
const map = (es: DayEntry[]) => Object.fromEntries(es.map((e) => [e.date, e]));
const temps = (start: string, vals: number[]) => vals.map((v, i) => entry(addDays(start, i), { bbt: v }));
const LOW = [36.4, 36.5, 36.4, 36.45, 36.5, 36.4];

describe("thermalShift", () => {
  it("finds three over six and the day before as ovulation", () => {
    const days = temps("2026-03-01", [...LOW, 36.6, 36.65, 36.7, 36.7]);
    const s = thermalShift(readingsFrom(map(days), "2026-03-01", "2026-03-31"));
    expect(s).toEqual({ coverline: 36.5, shiftStart: "2026-03-07", ovulationDay: "2026-03-06" });
  });
  it("needs the third reading 0.2 above", () => {
    const days = temps("2026-03-01", [...LOW, 36.55, 36.6, 36.65]);
    expect(thermalShift(readingsFrom(map(days), "2026-03-01", "2026-03-31"))).toBeNull();
  });
  it("needs all three above and six before", () => {
    expect(thermalShift(temps("2026-03-01", [...LOW, 36.6, 36.45, 36.8]).map((e) => ({ date: e.date, bbt: e.bbt! })))).toBeNull();
    expect(thermalShift(temps("2026-03-01", [36.4, 36.4, 36.4, 36.7, 36.7, 36.7]).map((e) => ({ date: e.date, bbt: e.bbt! })))).toBeNull();
  });
  it("ignores sparse readings spread over too many days", () => {
    const r = [0, 3, 6, 9, 12, 15, 18, 19, 20].map((o, i) => ({ date: addDays("2026-03-01", o), bbt: i < 6 ? 36.4 : 36.7 }));
    expect(thermalShift(r)).toBeNull();
  });
});

describe("fertilityToday", () => {
  const base = { cycleStart: "2026-03-01", predicted: { ovulation: "2026-03-14", fertileStart: "2026-03-09", fertileEnd: "2026-03-15" } };
  it("is low outside the window", () => {
    expect(fertilityToday({ ...base, today: "2026-03-03", days: {} }).level).toBe("low");
  });
  it("is high inside the predicted window and peak on the predicted day", () => {
    expect(fertilityToday({ ...base, today: "2026-03-10", days: {} }).level).toBe("high");
    expect(fertilityToday({ ...base, today: "2026-03-14", days: {} }).level).toBe("peak");
  });
  it("is peak with a positive test or egg white", () => {
    const t = fertilityToday({ ...base, today: "2026-03-05", days: map([entry("2026-03-05", { tags: ["tests.ovu_pos"] })]) });
    expect(t.level).toBe("peak");
    const e = fertilityToday({ ...base, today: "2026-03-05", days: map([entry("2026-03-05", { tags: ["discharge.egg_white"] })]) });
    expect(e.level).toBe("peak");
    const y = fertilityToday({ ...base, today: "2026-03-06", days: map([entry("2026-03-05", { tags: ["discharge.egg_white"] })]) });
    expect(y.level).toBe("high");
  });
  it("confirms ovulation and drops to low", () => {
    const days = map(temps("2026-03-01", [...LOW, 36.6, 36.65, 36.7, 36.7]));
    const f = fertilityToday({ ...base, today: "2026-03-10", days });
    expect(f.confirmedOvulation).toBe("2026-03-06");
    expect(f.level).toBe("low");
  });
});

describe("pregnancy", () => {
  it("applies Naegele's rule", () => {
    expect(dueDate("2026-01-01")).toBe("2026-10-08");
    expect(dueDate("2026-05-25")).toBe("2027-03-01");
    expect(dueDate("2026-12-31")).toBe("2027-10-07");
    expect(dueDate("2024-05-31")).toBe("2025-03-07");
    expect(dueDate("2026-01-01", 32)).toBe("2026-10-12");
  });
  it("stays within 3 days of 280 days", () => {
    for (const d of ["2026-03-10", "2026-07-02", "2026-11-20"]) expect(Math.abs(diffDays(addDays(d, 280), dueDate(d)))).toBeLessThanOrEqual(3);
  });
  it("computes week, day and trimester", () => {
    const p = pregnancyInfo("2026-01-01", "2026-02-12");
    expect(p).toMatchObject({ daysIn: 42, week: 6, day: 0, trimester: 1, dueDate: "2026-10-08" });
    expect(pregnancyInfo("2026-01-01", "2026-04-09")).toMatchObject({ week: 14, day: 0, trimester: 2 });
    expect(pregnancyInfo("2026-01-01", "2026-07-16")).toMatchObject({ week: 28, day: 0, trimester: 3 });
    expect(pregnancyInfo("2026-01-01", "2026-01-11")).toMatchObject({ week: 1, day: 3 });
  });
  it("clamps progress and counts days left", () => {
    expect(pregnancyInfo("2026-01-01", "2026-10-08").daysLeft).toBe(0);
    expect(pregnancyInfo("2026-01-01", "2026-10-20")).toMatchObject({ daysLeft: -12, progress: 1 });
    expect(pregnancyInfo("2026-01-01", "2026-01-01").progress).toBe(0);
  });
  it("validates the start date", () => {
    expect(lmpProblem("2026-02-30", "2026-03-01")).not.toBeNull();
    expect(lmpProblem("2026-03-02", "2026-03-01")).not.toBeNull();
    expect(lmpProblem("2025-01-01", "2026-03-01")).not.toBeNull();
    expect(lmpProblem("2026-02-01", "2026-03-01")).toBeNull();
  });
});

describe("periInfo", () => {
  const cyc = (...lens: number[]) => lens.map((length, i) => ({ start: addDays("2025-01-01", i * 30), length, periodLength: 4 }));
  it("measures variability, jumps and long cycles", () => {
    const p = periInfo(cyc(28, 28, 28, 28), "2026-12-01", {}, "2026-12-17");
    expect(p).toMatchObject({ cycles: 4, meanLength: 28, variability: 0, maxJump: 0, longCycles: 0, daysSinceLast: 16 });
    const q = periInfo(cyc(30, 45, 70, 90), "2026-12-01", {}, "2026-12-17");
    expect(q.longCycles).toBe(2);
    expect(q.maxJump).toBe(25);
    expect(q.variability).toBeGreaterThan(20);
  });
  it("uses only the last 12 cycles", () => {
    const p = periInfo(cyc(80, 80, ...Array(12).fill(28)), null, {}, "2026-12-17");
    expect(p.cycles).toBe(12);
    expect(p.longCycles).toBe(0);
    expect(p.monthsSinceLast).toBeNull();
  });
  it("counts months since the last period", () => {
    expect(periInfo([], "2026-06-17", {}, "2026-12-17").monthsSinceLast).toBe(6);
  });
  it("counts symptoms per month over 90 days", () => {
    const es = [
      entry("2026-12-10", { tags: ["body.hot_flash", "peri.brain_fog"] }),
      entry("2026-12-11", { tags: ["body.hot_flash", "body.night_sweat"] }),
      entry("2026-12-12", { tags: ["body.hot_flash"] }),
      entry("2026-08-01", { tags: ["body.hot_flash"] }),
    ];
    const p = periInfo([], null, map(es), "2026-12-17");
    expect(p.perMonth.hotFlash).toBe(1);
    expect(p.perMonth.nightSweat).toBe(0.3);
    expect(p.perMonth.peri).toBe(0.3);
    expect(p.windowDays).toBe(3);
  });
  it("summarizes", () => {
    expect(periSummary(periInfo(cyc(28, 28), "2026-12-01", {}, "2026-12-17"))).toMatch(/more periods/);
    expect(periSummary(periInfo(cyc(28, 28, 28, 28), "2025-12-01", {}, "2026-12-17"))).toMatch(/12 months/);
    expect(periSummary(periInfo(cyc(28, 40, 28, 38), "2026-12-01", {}, "2026-12-17"))).toMatch(/week or more/);
    expect(periSummary(periInfo(cyc(28, 70, 28, 29), "2026-12-01", {}, "2026-12-17"))).toMatch(/60 days/);
  });
});
