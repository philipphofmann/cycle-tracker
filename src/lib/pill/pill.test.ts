import { describe, expect, it } from "vitest";
import { isOverdue, markOf, nextBreak, nextMark, packCells, packSize, parseConfig, pillInfo, withMark, type PillConfig } from "./pill";

const cfg = (type: PillConfig["type"], start = "2026-01-01"): PillConfig => ({ enabled: true, type, start, time: "21:00" });

describe("pillInfo", () => {
  it("is null before the start", () => {
    expect(pillInfo(cfg("21+7"), "2025-12-31")).toBeNull();
  });
  it("21+7 has 21 active days and 7 break days", () => {
    const c = cfg("21+7");
    expect(pillInfo(c, "2026-01-01")).toMatchObject({ pack: 1, day: 1, active: true, pill: 1 });
    expect(pillInfo(c, "2026-01-21")).toMatchObject({ day: 21, active: true, pill: 21 });
    expect(pillInfo(c, "2026-01-22")).toMatchObject({ day: 22, active: false, pill: null, breakEnds: "2026-01-28" });
    expect(pillInfo(c, "2026-01-28")).toMatchObject({ day: 28, active: false, breakEnds: "2026-01-28" });
    expect(pillInfo(c, "2026-01-29")).toMatchObject({ pack: 2, day: 1, active: true });
  });
  it("24+4 has 24 active days and 4 break days", () => {
    const c = cfg("24+4");
    expect(pillInfo(c, "2026-01-24")).toMatchObject({ day: 24, active: true });
    expect(pillInfo(c, "2026-01-25")).toMatchObject({ day: 25, active: false, breakEnds: "2026-01-28" });
    expect(pillInfo(c, "2026-01-29")).toMatchObject({ pack: 2, day: 1, active: true });
  });
  it("28 has no break", () => {
    const c = cfg("28");
    for (let i = 1; i <= 28; i++) expect(pillInfo(c, `2026-01-${String(i).padStart(2, "0")}`)?.active).toBe(true);
    expect(pillInfo(c, "2026-01-29")).toMatchObject({ pack: 2, day: 1 });
    expect(pillInfo(c, "2026-01-28")?.pillsInPack).toBe(28);
  });
  it("crosses month and year ends", () => {
    const c = cfg("21+7", "2026-12-20");
    expect(pillInfo(c, "2027-01-01")).toMatchObject({ pack: 1, day: 13 });
    expect(pillInfo(c, "2027-01-17")).toMatchObject({ pack: 2, day: 1 });
  });
  it("handles a leap day", () => {
    const c = cfg("24+4", "2028-02-20");
    expect(pillInfo(c, "2028-03-01")).toMatchObject({ day: 11 });
    expect(pillInfo(c, "2028-03-18")).toMatchObject({ pack: 1, day: 28 });
    expect(pillInfo(c, "2028-03-19")).toMatchObject({ pack: 2, day: 1 });
  });
  it("is stable across DST changes", () => {
    const c = cfg("21+7", "2026-03-20");
    expect(pillInfo(c, "2026-03-29")).toMatchObject({ day: 10 });
    expect(pillInfo(c, "2026-03-30")).toMatchObject({ day: 11 });
    const d = cfg("28", "2026-10-15");
    expect(pillInfo(d, "2026-10-25")).toMatchObject({ day: 11 });
    expect(pillInfo(d, "2026-11-12")).toMatchObject({ pack: 2, day: 1 });
  });
  it("counts 400 days with a full cycle of day numbers", () => {
    for (const t of ["21+7", "24+4", "28"] as const) {
      const c = cfg(t, "2026-02-15");
      let d = "2026-02-15";
      const { length } = packSize(t);
      for (let i = 0; i < 400; i++) {
        expect(pillInfo(c, d)?.day).toBe((i % length) + 1);
        const [y, m, day] = d.split("-").map(Number);
        d = new Date(Date.UTC(y, m - 1, day + 1)).toISOString().slice(0, 10);
      }
    }
  });
});

describe("nextBreak", () => {
  it("finds the break in the current pack", () => {
    expect(nextBreak(cfg("21+7"), "2026-01-10")).toEqual({ start: "2026-01-22", end: "2026-01-28", inDays: 12 });
  });
  it("on the last active day the break starts tomorrow", () => {
    expect(nextBreak(cfg("24+4"), "2026-01-24")).toEqual({ start: "2026-01-25", end: "2026-01-28", inDays: 1 });
  });
  it("inside a break it returns the break of the next pack", () => {
    expect(nextBreak(cfg("21+7"), "2026-01-22")).toMatchObject({ start: "2026-02-19", end: "2026-02-25" });
  });
  it("on a break start day it returns the next one", () => {
    expect(nextBreak(cfg("21+7"), "2026-01-22")?.start).toBe("2026-02-19");
  });
  it("before the start it returns the first break", () => {
    expect(nextBreak(cfg("21+7"), "2025-12-01")?.start).toBe("2026-01-22");
  });
  it("is null for continuous packs", () => {
    expect(nextBreak(cfg("28"), "2026-01-10")).toBeNull();
  });
});

describe("packCells", () => {
  it("returns 28 cells starting at the pack start", () => {
    const cells = packCells(cfg("21+7"), "2026-02-05");
    expect(cells).toHaveLength(28);
    expect(cells[0]).toEqual({ date: "2026-01-29", day: 1, active: true });
    expect(cells[20].active).toBe(true);
    expect(cells[21].active).toBe(false);
    expect(cells[27].date).toBe("2026-02-25");
  });
  it("is empty before the start", () => {
    expect(packCells(cfg("28"), "2025-01-01")).toEqual([]);
  });
});

describe("marks", () => {
  it("keeps other tags", () => {
    expect(withMark(["pain.cramps"], "taken")).toEqual(["pain.cramps", "meds.pill_taken"]);
    expect(withMark(["meds.pill_taken", "mood.calm"], "missed")).toEqual(["mood.calm", "meds.pill_missed"]);
    expect(withMark(["meds.pill_missed", "mood.calm"], null)).toEqual(["mood.calm"]);
  });
  it("reads the mark and cycles", () => {
    expect(markOf(["meds.pill_missed"])).toBe("missed");
    expect(markOf([])).toBeNull();
    expect(nextMark(null)).toBe("taken");
    expect(nextMark("taken")).toBe("missed");
    expect(nextMark("missed")).toBeNull();
  });
});

describe("isOverdue", () => {
  const c = cfg("21+7");
  const at = (h: number, m: number) => new Date(2026, 0, 5, h, m);
  it("is false before the usual time", () => expect(isOverdue(c, "2026-01-05", [], at(20, 59))).toBe(false));
  it("is true at and after the usual time", () => {
    expect(isOverdue(c, "2026-01-05", [], at(21, 0))).toBe(true);
    expect(isOverdue(c, "2026-01-05", ["pain.cramps"], at(23, 30))).toBe(true);
  });
  it("is false when marked", () => {
    expect(isOverdue(c, "2026-01-05", ["meds.pill_taken"], at(22, 0))).toBe(false);
    expect(isOverdue(c, "2026-01-05", ["meds.pill_missed"], at(22, 0))).toBe(false);
  });
  it("is false on break days, when off and before the start", () => {
    expect(isOverdue(c, "2026-01-23", [], at(22, 0))).toBe(false);
    expect(isOverdue({ ...c, enabled: false }, "2026-01-05", [], at(22, 0))).toBe(false);
    expect(isOverdue(c, "2025-12-30", [], at(22, 0))).toBe(false);
  });
});

describe("parseConfig", () => {
  it("accepts good data and rejects bad data", () => {
    expect(parseConfig({ type: "24+4", start: "2026-01-01", time: "08:30" })).toEqual({ enabled: true, type: "24+4", start: "2026-01-01", time: "08:30" });
    expect(parseConfig({ type: "30", start: "2026-01-01", time: "08:30" })).toBeNull();
    expect(parseConfig({ type: "28", start: "2026-02-30", time: "08:30" })).toBeNull();
    expect(parseConfig({ type: "28", start: "2026-01-01", time: "8:30" })).toBeNull();
    expect(parseConfig(undefined)).toBeNull();
  });
});
